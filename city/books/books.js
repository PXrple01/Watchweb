(() => {
  const english = () => document.documentElement.lang === 'en';
  const labels = (de, en) => english() ? en : de;
  const file = path => window.kassettoAssets?.[path] ?? path;
  // Japanese books open to the right and have their spine there, Korean ones to the left.
  const books = {
    bluelock: { name: 'Blue Lock', volume: '01', origin: 'JP · 2018', bind: 'right', kana: 'ブルーロック', lang: 'ja', art: ['ball', 'boots', 'padlock', 'cup', 'playbook', 'whistle'],
      names: [['Schuss', 'Shot'], ['Fußballschuhe', 'Football boots'], ['Schloss', 'Padlock'], ['Pokal', 'Trophy'], ['Spielzug', 'Play'], ['Pfeife', 'Whistle']] },
    pickmeup: { name: 'Pick Me Up!', volume: '02', origin: 'KR · 2022', bind: 'left', kana: '픽 미 업!', lang: 'ko', art: ['capsule', 'campfire', 'tower', 'key', 'hourglass', 'mimic'],
      names: [['Kapsel', 'Capsule'], ['Lagerfeuer', 'Campfire'], ['Turm', 'Tower'], ['Schlüssel', 'Key'], ['Sanduhr', 'Hourglass'], ['Schatz', 'Treasure']] },
    overgeared: { name: 'Overgeared', volume: '03', origin: 'KR · 2020', bind: 'left', kana: '템빨', lang: 'ko', art: ['forge', 'helmet', 'headset', 'gauntlet', 'blade', 'buckler'],
      names: [['Schmiede', 'Forge'], ['Helm', 'Helmet'], ['VR-Brille', 'VR headset'], ['Faust', 'Fist'], ['Klinge', 'Blade'], ['Schild', 'Shield']] }
  };
  for (const [id, { names }] of Object.entries(books)) {
    Object.defineProperty(window.coverChoices, id, { get: () => names.map(name => labels(...name)) });
  }
  const tapeArt = window.coverArt;
  window.coverArt = (id, variant = 0) => books[id] ?
    `<img class="kt-art" src="${file(`books/${books[id].art[variant] ?? books[id].art[0]}.webp`)}" alt="" decoding="sync" draggable="false">` : tapeArt(id, variant);

  // The card from the pocket of a lending library. Every row is a stamp: chapter and day.
  window.lendingCard = (stamps, rows = 5) => `<span class="kt-card"><span class="kt-card-head"><b>${labels('LEIHKARTE', 'LENDING CARD')}</b><i>${labels('KAPITEL', 'CHAPTER')}</i><i>${labels('DATUM', 'DATE')}</i></span>${
    Array.from({ length: rows }, (_, i) => `<span class="kt-card-row">${stamps[i] ? `<b>${stamps[i].text}</b><b>${stamps[i].date}</b>` : '<b></b><b></b>'}</span>`).join('')}</span>`;

  // A leaf of a tear-off calendar: on this day the next chapter will probably come.
  const leaflet = ({ state, chapter, month = '', day = '', word, note, sunday }) => `<span class="kt-due${sunday ? ' sunday' : ''}" data-state="${state}"><i>${chapter}</i><small>${month}</small><b>${day}</b><strong${
    word.length > 8 ? ' class="long"' : ''}>${word}</strong><em>${note}</em></span>`;

  // "state": how many chapters are read, two lines for the paper band and the last stamps.
  window.createBook = function createBook(id, state, variant = 0, title = '') {
    const { name, volume, origin, bind, kana, lang } = books[id] ?? {
      name:title, volume:'EX', origin:'KASSETTO', bind:'right'
    }
    const book = document.createElement('button');
    book.type = 'button';
    book.className = 'kt-tape kt-book kt-' + id;
    book.dataset.print = String(variant);
    book.dataset.bind = bind;
    const logo = !books[id] ? '<b class="kt-logo"></b>' : `<img class="kt-logo" src="${file(`assets/${id}-logo.svg`)}" alt="" decoding="sync" draggable="false">`;
    const strip = !books[id] ? '' : `<img class="kt-kana" lang="${lang}" src="${file(`books/${id}-kana.svg`)}" alt="${kana}" decoding="sync">`;
    const band = '<span class="kt-band"><small></small><strong></strong><i></i></span>';
    book.innerHTML = `
      <span class="kt-model" aria-hidden="true">
        <span class="kt-case">
          <span class="kt-front">
            ${window.coverArt(id, variant)}
            <span class="kt-imprint"><span><b>///</b> KASSETTO COMICS</span>${labels('BAND', 'VOL.')} ${volume}</span>
            ${logo}${strip}${band}
          </span>
          <span class="kt-back">
            ${strip}${logo}
            <span class="kt-pocket">${window.lendingCard([])}<span class="kt-flap"><small>${labels('GELESEN', 'READ')}</small><b></b><span class="kt-progress"></span></span></span>
            <span class="kt-meta">${origin} · ${labels('LEIHBÜCHEREI', 'LENDING LIBRARY')}</span>
          </span>
          <span class="kt-spine"><em>${volume}</em>${logo}<span class="kt-band"></span></span>
          <span class="kt-edge"></span>
          <span class="kt-base"></span>
        </span>
      </span>`;
    if (!books[id]) for (const label of book.querySelectorAll('.kt-logo')) label.textContent = name
    book.setAttribute('aria-label', name);
    book.turn = flipped => { book.dataset.flipped = String(Boolean(flipped)); };
    book.update = ({ count, total, line, headline, stamps, due }) => {
      book.querySelector('.kt-front small').textContent = line;
      const title = book.querySelector('.kt-front strong');
      title.textContent = headline;
      title.classList.toggle('long', headline.length > 11);
      book.querySelector('.kt-flap b').textContent = `${count} / ${total}`;
      book.querySelector('.kt-due')?.remove();
      book.querySelector('.kt-card').outerHTML = window.lendingCard(stamps) + (due ? leaflet(due) : '');
      book.querySelector('.kt-pocket').classList.toggle('kt-two', Boolean(due));
      book.style.setProperty('--kt-watched', (total ? count / total : 0) * 100 + '%');
      book.setAttribute('aria-description', labels(`${count} von ${total} Kapiteln gelesen`, `${count} of ${total} chapters read`) + (due ? '. ' + due.text : ''));
    };
    book.turn(false);
    book.update(state);
    return book;
  };
})();
