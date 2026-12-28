(() => {
  const english = () => document.documentElement.lang === 'en';
  const labels = (de, en) => english() ? en : de;
  window.coverChoices = {
    get onepiece() { return labels(['Strohhut', 'Piratenflagge', 'Flying Lamb'], ['Straw hat', 'Pirate flag', 'Going Merry']); },
    get naruto() { return labels(['Kunai', 'Ramen', 'Stirnband'], ['Kunai', 'Ramen', 'Headband']); },
    get bleach() { return labels(['Hollow-Maske', 'Zangetsu', 'Höllenschmetterling'], ['Hollow mask', 'Zangetsu', 'Hell butterfly']); },
    get ippo() { return labels(['Boxhandschuh', 'Meistergürtel', 'Fischerboot'], ['Boxing glove', 'Title belt', 'Fishing boat']); },
    get monster() { return labels(['Bilderbuch', 'Stethoskop', 'Villa der roten Rosen'], ['Picture book', 'Stethoscope', 'Red Rose Mansion']); },
    get fmab() { return labels(['Taschenuhr', 'Automail', 'Flamels Kreuz'], ['Pocket watch', 'Automail', 'Flamel’s cross']); },
    get shangrila() { return labels(['Doppelklingen', 'Visier', 'Hasenmünze'], ['Twin blades', 'Visor', 'Rabbit coin']) },
    get aoashi() { return labels(['Tornetz', 'Stollenschuh', 'Vogelblick'], ['Goal net', 'Football boot', 'Bird’s-eye view']) },
    get shadow() { return labels(['Klinge', 'Flügel', 'Kristall'], ['Blade', 'Grand piano', 'Crystal']) },
    get custom() { return labels(['Mixtape', 'Fuji', 'Neonstadt'], ['Mixtape', 'Fuji', 'Neon city']); }
  };

  const covers = {
    onepiece: { name: 'One Piece', year: 1999, volume: '01', kana: 'ワンピース' },
    naruto: { name: 'Naruto', subtitle: 'Shippuden', year: 2007, volume: '02', kana: 'ナルト 疾風伝' },
    bleach: { name: 'Bleach', year: 2004, volume: '03', kana: 'ブリーチ' },
    ippo: { name: 'Hajime no', subtitle: 'Ippo', year: 2000, volume: '04', kana: 'はじめの一歩' },
    monster: { name: 'Monster', year: 2004, volume: '05', kana: 'モンスター' },
    fmab: { name: 'Fullmetal Alchemist', subtitle: 'Brotherhood', year: 2009, volume: '06', kana: '鋼の錬金術師' },
    shangrila: { name: 'Shangri-La', subtitle: 'Frontier', year: 2023, volume: '07', kana: 'シャングリラ・フロンティア' },
    aoashi: { name: 'Ao Ashi', year: 2022, volume: '08', kana: 'アオアシ' },
    shadow: { name: 'The Eminence in', subtitle: 'Shadow', year: 2022, volume: '09', kana: '陰の実力者になりたくて！' },
    custom: { volume: 'EX' }
  };

  // The printed drawings of the folder "artwork", in the order of the names above.
  const art = {
    onepiece: ['straw-hat', 'flag', 'ship'], naruto: ['kunai', 'ramen', 'headband'], bleach: ['hollow', 'zangetsu', 'butterfly'],
    ippo: ['glove', 'belt', 'boat'], monster: ['book', 'stethoscope', 'mansion'], fmab: ['watch', 'automail', 'flamel'],
    shangrila: ['twinfang', 'visor', 'rabbit'],
    aoashi: ['goal', 'cleat', 'pitch'],
    shadow: ['ebony', 'piano', 'relic'],
    custom: ['mixtape', 'fuji', 'neon'], member: ['mixtape']
  };
  const file = path => window.kassettoAssets?.[path] ?? path;
  // A real image that is decoded at once. Safari unpacks backgrounds later on its own
  // schedule and showed empty covers until then. A new series without a drawing of its
  // own gets the ones for series you add yourself.
  window.coverArt = (id, variant = 0) => {
    const drawings = art[id] ?? art.custom;
    return `<img class="kt-art" src="${file(`vhs/${drawings[variant] ?? drawings[0]}.webp`)}" alt="" decoding="sync" draggable="false">`;
  };

  // Fit long handwritten labels without depending on the tape's eventual size.
  // Split near word boundaries, then stretch each line to its print width.
  function printTitle(node, title) {
    const chars = Array.from(title.toUpperCase());
    const weight = ch => /[WM@]/.test(ch) ? 1.5 : /[ I.,!]/.test(ch) ? .55 : ch.codePointAt(0) > 1023 ? 2 : 1;
    const measure = a => a.reduce((sum, ch) => sum + weight(ch), 0);
    const lines = [];
    let left = Math.min(4, Math.ceil(measure(chars) / 13));
    while (left > 1) {
      const target = measure(chars) / left;
      let split = 1;
      let best = Infinity;
      for (let i = 1; i < chars.length; i++) {
        const penalty = Math.abs(measure(chars.slice(0, i)) - target) + (chars[i] === ' ' ? 0 : target / 3);
        if (penalty < best) { best = penalty; split = i; }
      }
      lines.push(chars.splice(0, split).join('').trim());
      if (chars[0] === ' ') chars.shift();
      left--;
    }
    lines.push(chars.join('').trim());
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 450 175');
    const pitch = 164 / lines.length;
    const size = Math.min(141, pitch * 1.1);
    lines.forEach((line, i) => {
      const text = document.createElementNS(ns, 'text');
      text.setAttribute('x', 225);
      text.setAttribute('y', 87.5 + (i + .5 - lines.length / 2) * pitch + size * .35);
      text.setAttribute('font-size', size);
      text.setAttribute('text-anchor', 'middle');
      text.setAttribute('textLength', Math.min(441, measure(Array.from(line)) * size * .48));
      text.setAttribute('lengthAdjust', 'spacingAndGlyphs');
      text.textContent = line;
      svg.append(text);
    });
    node.append(svg);
  }

  window.createTape = function createTape(id, seen, total, variant = 0, customName = '') {
    const { name, subtitle, volume, year, kana } = covers[id];
    const custom = id === 'custom';
    const title = custom ? (String(customName).trim().replace(/\s+/g, ' ') || labels('Meine Serie', 'My series'))
      : subtitle ? `${name} ${subtitle}` : name;
    const strip = custom ? '' :
      `<img class="kt-kana" lang="ja" src="${file(`vhs/${id}-kana.svg`)}" alt="${kana}">`;
    const tape = document.createElement('button');
    tape.type = 'button';
    tape.className = 'kt-tape kt-' + id;
    tape.dataset.print = String(variant);
    tape.dataset.motif = art[id][variant] ?? art[id][0]
    const label = `<span class="kt-label"><span><b>///</b> KASSETTO VIDEO</span>VOL. ${volume}</span>`;
    const edge = `<b>VHS</b><strong></strong> KV ${volume}`;
    const reel = '<span class="kt-reel"><i></i></span>';
    tape.innerHTML = `
      <span class="kt-model" aria-hidden="true">
        <span class="kt-case">
          <span class="kt-cassette">
            <span class="kt-cap"></span>
            <span class="kt-rim"></span>
            <span class="kt-rim kt-right"></span>
          </span>
          <span class="kt-front">
            ${window.coverArt(id, variant)}
            ${label}
            <strong class="kt-title"></strong>
            ${strip}
            <span class="kt-footer"><b>VHS</b><span>HI-FI<br>STEREO</span><em>${custom ? 'STUDIO' : 'JAPAN'}</em><i>${year || 'HQ'}</i></span>
          </span>
          <span class="kt-back">
            ${label}
            <strong></strong>
            <span class="kt-windows">${reel}${reel}</span>
            ${labels('GESEHENE FOLGEN', 'EPISODES WATCHED')}
            <b></b>
            <span class="kt-progress"></span>
            <span class="kt-meta">${custom ? 'STUDIO' : 'JP · ' + year} · HI-FI</span>
          </span>
          <span class="kt-spine">${edge}</span>
          <span class="kt-spine kt-side">${edge}</span>
          <span class="kt-base"></span>
        </span>
      </span>`;
    const front = tape.querySelector('.kt-title');
    const back = tape.querySelector('.kt-back > strong');
    if (custom) {
      printTitle(front, title);
      back.append(front.firstChild.cloneNode(true));
    } else {
      front.textContent = name;
      if (subtitle) {
        const sub = document.createElement('small');
        sub.textContent = subtitle;
        front.append(sub);
      }
      back.textContent = title;
    }
    tape.querySelectorAll('.kt-spine strong').forEach(edge => { edge.textContent = title; });
    tape.setAttribute('aria-label', title);
    tape.turn = flipped => { tape.dataset.flipped = String(Boolean(flipped)); };
    tape.update = (watched, count) => {
      const ratio = count ? watched / count : 0;
      const stats = `${watched} / ${count}`;
      tape.querySelector('.kt-back > b').textContent = stats;
      tape.setAttribute('aria-description', labels(`${watched} von ${count} Folgen gesehen`, `${watched} of ${count} episodes watched`));
      tape.style.setProperty('--kt-watched', ratio * 100 + '%');
      // The cross-sectional area of each coil tracks playback.
      tape.querySelectorAll('.kt-reel').forEach((reel, index) => {
        const amount = index === 0 ? 1 - ratio : ratio;
        reel.style.setProperty('--kt-radius', Math.sqrt(.16 + .84 * amount));
      });
    };
    tape.turn(false);
    tape.update(seen, total);
    return tape;
  };
})();
