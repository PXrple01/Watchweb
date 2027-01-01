// Runs the rules of Phase Shift inside of Godot. They are written in JavaScript and shared with
// the browser version, so this is only a thin bridge: text goes in, text or a row of numbers comes out.
#include <godot_cpp/classes/ref_counted.hpp>
#include <godot_cpp/core/class_db.hpp>
#include <godot_cpp/godot.hpp>
#include <godot_cpp/variant/packed_float32_array.hpp>
#include <godot_cpp/variant/utility_functions.hpp>

#include <chrono>
#include <cstdlib>
#include <cstring>
#include <vector>

extern "C" {
#include "quickjs.h"
}

using namespace godot;

// The rules ask for thousands of small pieces of memory in every picture. Here they come out of large sheets, sorted by size,
// and a piece that is given back waits for the next one of its size. That is much faster than asking Windows every time.
struct Sheets {
	static const size_t STEP = 16, MOST = 512, SHEET = 1 << 18, HEAD = 16;
	struct Piece { Piece *next; };
	Piece *loose[MOST / STEP + 1] = {};
	char *at = nullptr, *end = nullptr;
	std::vector<void *> sheets;
	size_t used = 0; // in bytes, everything that has not been given back

	void *take(size_t size) { // a head before every piece says how large it is
		size_t kind = size ? (size + STEP - 1) / STEP : 1, full = kind * STEP;
		char *p;
		if (size > MOST) {
			p = (char *)std::malloc(size + HEAD);
			if (!p) return nullptr;
			full = size;
		} else if (loose[kind]) {
			p = (char *)loose[kind] - HEAD;
			loose[kind] = loose[kind]->next;
		} else {
			if (size_t(end - at) < full + HEAD) {
				at = (char *)std::malloc(SHEET);
				if (!at) { end = nullptr; return nullptr; }
				end = at + SHEET;
				sheets.push_back(at);
			}
			p = at;
			at += full + HEAD;
		}
		*(size_t *)p = full;
		used += full;
		return p + HEAD;
	}
	static size_t size_of(const void *p) { return p ? *(const size_t *)((const char *)p - HEAD) : 0; }
	void give(void *p) {
		if (!p) return;
		size_t full = size_of(p);
		used -= full;
		if (full > MOST) { std::free((char *)p - HEAD); return; }
		Piece *one = (Piece *)p;
		one->next = loose[full / STEP];
		loose[full / STEP] = one;
	}
	void *change(void *p, size_t size) {
		if (!p) return take(size);
		size_t old = size_of(p);
		if (size <= old && (old <= MOST || size > MOST) && size * 2 >= old) return p; // it still fits
		if (old > MOST && size > MOST) {
			char *q = (char *)std::realloc((char *)p - HEAD, size + HEAD);
			if (!q) return nullptr;
			*(size_t *)q = size;
			used += size - old;
			return q + HEAD;
		}
		void *q = take(size);
		if (!q) return nullptr;
		memcpy(q, p, old < size ? old : size);
		give(p);
		return q;
	}
	~Sheets() { for (void *s : sheets) std::free(s); }
};
static const JSMallocFunctions sheet_functions = {
	[](void *all, size_t count, size_t size) -> void * { void *p = ((Sheets *)all)->take(count * size); if (p) memset(p, 0, count * size); return p; },
	[](void *all, size_t size) -> void * { return ((Sheets *)all)->take(size); },
	[](void *all, void *p) { ((Sheets *)all)->give(p); },
	[](void *all, void *p, size_t size) -> void * { return ((Sheets *)all)->change(p, size); },
	[](const void *p) -> size_t { return Sheets::size_of(p); }
};

class PhaseRules : public RefCounted {
	GDCLASS(PhaseRules, RefCounted)

	Sheets sheets;
	JSRuntime *runtime = nullptr;
	JSContext *context = nullptr;
	String error;

	static JSValue now(JSContext *c, JSValueConst, int, JSValueConst *) {
		using namespace std::chrono;
		return JS_NewFloat64(c, duration<double, std::milli>(steady_clock::now().time_since_epoch()).count());
	}
	static JSValue log(JSContext *c, JSValueConst, int argc, JSValueConst *argv) {
		String text;
		for (int i = 0; i < argc; i++) {
			const char *part = JS_ToCString(c, argv[i]);
			if (part) {
				text += String::utf8(part) + " ";
				JS_FreeCString(c, part);
			}
		}
		UtilityFunctions::print(text);
		return JS_UNDEFINED;
	}
	void blame() {
		JSValue e = JS_GetException(context), stack = JS_GetPropertyStr(context, e, "stack");
		const char *text = JS_ToCString(context, e), *where = JS_ToCString(context, stack);
		error = String::utf8(text ? text : "?") + "\n" + String::utf8(where ? where : "");
		if (text) JS_FreeCString(context, text);
		if (where) JS_FreeCString(context, where);
		JS_FreeValue(context, stack);
		JS_FreeValue(context, e);
	}

protected:
	static void _bind_methods() {
		ClassDB::bind_method(D_METHOD("load", "source"), &PhaseRules::load);
		ClassDB::bind_method(D_METHOD("ask", "name", "values"), &PhaseRules::ask);
		ClassDB::bind_method(D_METHOD("numbers", "name"), &PhaseRules::numbers);
		ClassDB::bind_method(D_METHOD("trouble"), &PhaseRules::trouble);
		ClassDB::bind_method(D_METHOD("tidy", "over"), &PhaseRules::tidy);
	}

public:
	PhaseRules() {
		runtime = JS_NewRuntime2(&sheet_functions, &sheets);
		JS_SetMaxStackSize(runtime, 0); // Godot may call from any thread, so the place of the stack is not fixed
		JS_SetGCThreshold(runtime, (size_t)-1); // tidying up takes longer than a picture may take, so only tidy() does it
		context = JS_NewContext(runtime);
		JSValue all = JS_GetGlobalObject(context), clock = JS_NewObject(context), console = JS_NewObject(context);
		JS_SetPropertyStr(context, clock, "now", JS_NewCFunction(context, now, "now", 0));
		JS_SetPropertyStr(context, all, "performance", clock);
		for (const char *name : { "log", "warn", "error" }) JS_SetPropertyStr(context, console, name, JS_NewCFunction(context, log, name, 1));
		JS_SetPropertyStr(context, all, "console", console);
		JS_FreeValue(context, all);
	}
	~PhaseRules() {
		JS_FreeContext(context);
		JS_FreeRuntime(runtime);
	}
	// Reads the rules. False: trouble() says why
	bool load(const String &source) {
		CharString text = source.utf8();
		JSValue done = JS_Eval(context, text.get_data(), text.length(), "rules.js", JS_EVAL_TYPE_GLOBAL);
		bool fine = !JS_IsException(done);
		if (!fine) blame();
		JS_FreeValue(context, done);
		return fine;
	}
	// Calls phase3d.ask(name, values). Both ways it is JSON text.
	String ask(const String &name, const String &values) {
		JSValue all = JS_GetGlobalObject(context), phase = JS_GetPropertyStr(context, all, "phase3d"), run = JS_GetPropertyStr(context, phase, "ask");
		CharString a = name.utf8(), b = values.utf8();
		JSValue list[2] = { JS_NewStringLen(context, a.get_data(), a.length()), JS_NewStringLen(context, b.get_data(), b.length()) };
		JSValue answer = JS_Call(context, run, phase, 2, list);
		String text;
		if (JS_IsException(answer)) {
			blame();
		} else {
			size_t size = 0;
			const char *words = JS_ToCStringLen(context, &size, answer);
			if (words) {
				text = String::utf8(words, size);
				JS_FreeCString(context, words);
			}
		}
		JS_FreeValue(context, answer);
		JSContext *one = nullptr; // everything that has waited for a promise
		while (JS_ExecutePendingJob(runtime, &one) > 0) {
		}
		for (JSValue v : list) JS_FreeValue(context, v);
		JS_FreeValue(context, run);
		JS_FreeValue(context, phase);
		JS_FreeValue(context, all);
		return text;
	}
	// The row of numbers phase3d.numbers[name], a Float32Array
	PackedFloat32Array numbers(const String &name) {
		PackedFloat32Array out;
		JSValue all = JS_GetGlobalObject(context), phase = JS_GetPropertyStr(context, all, "phase3d"), rows = JS_GetPropertyStr(context, phase, "numbers");
		JSValue row = JS_GetPropertyStr(context, rows, name.utf8().get_data());
		size_t start = 0, size = 0, each = 0, whole = 0;
		JSValue buffer = JS_GetTypedArrayBuffer(context, row, &start, &size, &each);
		if (JS_IsException(buffer)) {
			blame();
		} else {
			uint8_t *data = JS_GetArrayBuffer(context, &whole, buffer);
			if (data && size) {
				out.resize(size / 4);
				memcpy(out.ptrw(), data + start, size);
			}
		}
		JS_FreeValue(context, buffer);
		JS_FreeValue(context, row);
		JS_FreeValue(context, rows);
		JS_FreeValue(context, phase);
		JS_FreeValue(context, all);
		return out;
	}
	// Throws away what nobody needs any more, if more than so many megabytes are in use. Only for moments
	// when nothing moves, because it can take longer than one picture. Says how many megabytes are left.
	int tidy(int over) {
		if (int(sheets.used >> 20) >= over) JS_RunGC(runtime);
		return sheets.used >> 20;
	}
	// What went wrong last, or nothing
	String trouble() {
		String text = error;
		error = "";
		return text;
	}
};

static void start(ModuleInitializationLevel level) {
	if (level == MODULE_INITIALIZATION_LEVEL_SCENE) GDREGISTER_CLASS(PhaseRules);
}
static void stop(ModuleInitializationLevel) {}

extern "C" GDExtensionBool GDE_EXPORT phase_rules_start(GDExtensionInterfaceGetProcAddress address, GDExtensionClassLibraryPtr library, GDExtensionInitialization *init) {
	GDExtensionBinding::InitObject all(address, library, init);
	all.register_initializer(start);
	all.register_terminator(stop);
	all.set_minimum_library_initialization_level(MODULE_INITIALIZATION_LEVEL_SCENE);
	return all.init();
}
