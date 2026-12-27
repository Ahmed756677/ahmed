import { text, formatNumber } from './language.js';

const journalTitle = text('Quest journal', 'دفتر المهام');
const albumTitle = text('My collection','مقتنياتي');
const nearLabel = text('Nearby', 'بقربك');
const meters = n => formatNumber(n) + text('\u00a0m', '\u00a0م');
const ratio = (current, total) => '\u2066' + formatNumber(current) + ' / ' + formatNumber(total) + '\u2069';
const stepLabel = item => text('Step ', 'الخطوة ') + ratio(item.step, item.steps);

function element(tag, className, label) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (label != null) el.textContent = label;
  return el;
}

function button(label, onClick, className = '') {
  const el = element('button', className, label);
  el.type = 'button';
  el.addEventListener('click', onClick);
  return el;
}

function keepsake(slot,large=false) {
  const print=element('span','keepsake '+(slot<16?'sheet-a':'sheet-b'));
  if(large)print.classList.add('journal-stamp');
  print.style.backgroundPosition=(slot%4)*100/3+'% '+(Math.floor(slot/4)%4)*100/3+'%';
  print.setAttribute('aria-hidden','true');
  return print;
}

// The direction is relative to the traveller. Only the words change with the locale.
function direction(angle) {
  if (Math.abs(angle) < 16) return text('Ahead', 'أمامك');
  if (Math.abs(angle) > 164) return text('Behind you', 'خلفك');
  return angle > 0 ? text('To your right', 'عن يمينك') : text('To your left', 'عن يسارك');
}

export function createJournal(hud, actions, { icon, landmark, open, map, notify }) {
  hud.querySelector('.trail-heading').insertAdjacentHTML('beforeend', `
    <div class="journal-tools" hidden>
      <button id="journey-journal" type="button" aria-haspopup="dialog" aria-controls="journey-journal-dialog" aria-keyshortcuts="J" aria-label="${journalTitle}">
        ${icon('journal',20)}<span>${journalTitle}</span><kbd class="keyboard-guide" aria-hidden="true">J</kbd>
      </button>
      <button id="journey-find" type="button" hidden aria-haspopup="dialog" aria-controls="journey-journal-dialog">
        <span class="find-needle">${icon('bearing',18)}</span>
        ${icon('secret',19)}<span class="find-name"></span><bdi></bdi><kbd class="keyboard-guide" aria-hidden="true">E</kbd>
      </button>
    </div>`);
  hud.insertAdjacentHTML('beforeend', `
    <dialog class="trail-dialog journal-dialog" id="journey-journal-dialog" aria-labelledby="journal-title">
      <header class="sheet-head"><h2 id="journal-title">${journalTitle}</h2>
        <button type="button" class="journal-total" aria-controls="journey-album" aria-expanded="false"></button>
        <button class="sheet-close" aria-label="${text('Close journal','أغلق الدفتر')}" type="button">${icon('close')}</button>
      </header>
      <div class="journal-spread">
        <div class="journal-index">
          <div class="journal-region">
            <div class="journal-sketch"></div>
            <div><h3></h3><p></p></div>
          </div>
          <div class="journal-entries" role="group" aria-label="${text('Quests and secrets','المهام والأسرار')}"></div>
          <p>${text('These discoveries are optional. Follow the stars to finish your journey.', 'الاستكشاف اختياري. اتبع النجوم لإكمال رحلتك.')}</p>
          <button class="journal-map" type="button" aria-haspopup="dialog">${icon('map',18)}
            ${text('Change region','غيّر المنطقة')}<kbd class="keyboard-guide" aria-hidden="true">M</kbd>
          </button>
        </div>
        <section class="journal-page" aria-labelledby="entry-title">
          <button type="button" class="journal-back">${icon('turn',17)} ${text('All entries','كل الصفحات')}</button>
          <div class="journal-detail"></div>
        </section>
      </div>
      <section id="journey-album" aria-label="${albumTitle}" hidden>
        <div class="album-shelves"></div>
        <div class="album-view" aria-live="polite" aria-atomic="true"></div>
      </section>
    </dialog>`);

  const tools = hud.querySelector('.journal-tools');
  const trigger = tools.querySelector('#journey-journal');
  const cue = tools.querySelector('#journey-find');
  const needle = cue.querySelector('.find-needle');
  const cueName = cue.querySelector('.find-name');
  const range = cue.querySelector('bdi');
  const key = cue.querySelector('kbd');
  const dialog = hud.querySelector('.journal-dialog');
  const entries = dialog.querySelector('.journal-entries');
  const detail = dialog.querySelector('.journal-detail');
  const pageMode = matchMedia('(max-width:43rem)');
  const album=dialog.querySelector('#journey-album');
  const total=dialog.querySelector('.journal-total');
  const shelves=album.querySelector('.album-shelves');
  const display=album.querySelector('.album-view');
  let state = null, selected = null, cueId = null, lastCue = {}, revision;
  let changing = false;
  const find = id => state?.items.find(item => item.id === id);

  function titleOf(item) {
    if (!item.secret || item.done) return item.title;
    const number = state.items.filter(entry => entry.secret).findIndex(entry => entry.id === item.id) + 1;
    return text('Secret ', 'السرّ ') + formatNumber(number);
  }

  function updateCue(mainAction) {
    const nearby = find(state.nearby);
    const pin = find(state.pinned);
    const item = nearby || (pin?.secret ? null : pin);
    if (!item || item.done) {
      if (!cue.hidden) cue.hidden = true;
      cueId = null;
      return;
    }
    const close = !!nearby;
    const shortcut = close && !mainAction;
    const angle = close ? 0 : Math.round(item.bearing);
    const distance = close ? null : item.distance;
    const name = close ? item.action : item.site;
    const blocked = !close && state.blocked;
    if (cueId !== item.id || close !== lastCue.close || shortcut !== lastCue.shortcut) {
      cue.hidden = false;
      cueId = item.id;
      cue.classList.toggle('is-near', close);
      range.hidden = close;
      key.hidden = !shortcut;
      if (shortcut) cue.setAttribute('aria-keyshortcuts','E');
      else cue.removeAttribute('aria-keyshortcuts');
    }
    if (name !== lastCue.name) cueName.textContent = name;
    if (!close && (lastCue.close || angle !== lastCue.angle)) needle.style.transform = 'rotate(' + angle + 'deg)';
    if (!close && distance !== lastCue.distance) range.textContent = meters(distance);
    const turn = close ? '' : direction(((angle % 360 + 540) % 360) - 180);
    if (turn !== lastCue.turn || name !== lastCue.name || distance !== lastCue.distance || blocked !== lastCue.blocked) {
      cue.title = close ? nearLabel + ' · ' + name :
        [name, turn, meters(distance), blocked ? text('Guide unavailable','التوجيه غير متاح') : ''].filter(Boolean).join(' · ');
      cue.setAttribute('aria-label',cue.title);
    }
    lastCue = { close, shortcut, name, angle, distance, turn, blocked };
  }

  function pageRevision() {
    const item = find(selected);
    return [state.count, state.pinned, state.guided, state.blocked, state.nearby,
      item?.step, item?.done, item?.within, item?.distance].join('/');
  }
  function update(next, mainAction) {
    // A hash change can relocate the traveller even while a dialog is open.
    if (dialog.open && next?.index !== state.index) dialog.close();
    if (!!next !== !!state) tools.hidden = !next;
    if (next?.blocked && (!state?.blocked || state.pinned !== next.pinned)) {
      notify(text('Path blocked. Follow the compass manually.', 'المسار مغلق. اتبع البوصلة بنفسك.'));
    }
    state = next || null;
    if (!state) return;
    updateCue(mainAction);
    // Paused frames and a failed guess must preserve focus, scroll and every input.
    if (dialog.open && !changing && pageRevision() !== revision) {
      const item = find(selected);
      if (item) renderBook(item);
      else dialog.close();
    }
  }

  function showAlbum(open) {
    const count=ratio(state.count,state.total);
    album.hidden=!open;
    dialog.querySelector('.journal-spread').hidden=open;
    dialog.querySelector('#journal-title').textContent=open?albumTitle:journalTitle;
    total.setAttribute('aria-expanded',String(open));
    total.textContent=open?text('Back to journal','العودة للدفتر'):albumTitle+' '+count;
    dialog.scrollTop=0;
    if(!open)return;

    function select(item,region,scroll) {
      for(const b of shelves.querySelectorAll('button')){
        b.setAttribute('aria-pressed',String(b.dataset.item===item.id));
      }
      display.replaceChildren(element('p','album-number',region+' · '+count),
        keepsake(item.slot,true),element('h3','',item.artefact),
        element('p','album-story',item.title), element('p','',item.reward));
      if(scroll&&pageMode.matches)display.scrollIntoView({block:'nearest'});
    }
    const current=find(selected);
    let first;
    shelves.replaceChildren();
    for(const region of state.keepsakes){
      const rack=element('section','album-rack');
      rack.append(element('h3','',region.name));
      for(const item of region.objects){
        if(!item){
          const cell=element('span','unclaimed');
          cell.innerHTML=icon('secret',16);
          cell.setAttribute('aria-hidden','true');
          rack.append(cell);
          continue;
        }
        const cell=button(null,()=>select(item,region.name,true));
        cell.dataset.item=item.id;
        cell.setAttribute('aria-label',region.name+' · '+item.artefact);
        cell.title=item.artefact;
        cell.append(keepsake(item.slot));
        rack.append(cell);
        if(!first||current?.id===item.id)first={item,region};
      }
      shelves.append(rack);
    }
    if(first)select(first.item,first.region.name,false);
    else display.replaceChildren(element('p','album-number',count),
      element('h3','',text('Your first keepsake','أولى مقتنياتك')),
      element('p','',text('Complete a quest or find a secret to keep an object from that place.',
        'أنهِ مهمة أو اكتشف سرًّا لتحصل على قطعة من المنطقة.')));
  }
  total.addEventListener('click',()=>showAlbum(album.hidden));

  function focusEntry() {
    dialog.scrollTop = 0;
    const heading = dialog.querySelector('#entry-title');
    const onIndex = pageMode.matches && !dialog.classList.contains('reading');
    const target = onIndex ? entries.querySelector('[aria-current]') : heading;
    target?.focus({ preventScroll:true });
    if (onIndex) target?.scrollIntoView({block:'nearest'});
  }
  function inspect(id) {
    if (!state || dialog.open) return;
    const item = id != null ? find(id) : find(state.nearby) || find(state.pinned) ||
      state.items.find(entry => !entry.done) || state.items[0];
    if (!item) return;
    dialog.classList.toggle('reading',id != null);
    renderBook(item);
    open(dialog);
    if (!dialog.open) return;
    if (id != null) focusEntry();
    else entries.querySelector('[aria-current]')?.focus();
  }
  trigger.addEventListener('click', () => inspect());
  cue.addEventListener('click', () => inspect(cueId));
  dialog.querySelector('.journal-map').addEventListener('click', () => { dialog.close(); map(); });
  dialog.querySelector('.journal-back').addEventListener('click', () => {
    dialog.classList.remove('reading');
    focusEntry();
  });
  pageMode.addEventListener('change', () => {
    if (dialog.open && album.hidden && !document.activeElement?.getClientRects().length) focusEntry();
  });

  function entryButton(item) {
    const row = button(null, () => {
      dialog.classList.add('reading');
      showPage(item);
      focusEntry();
    });
    row.dataset.entry = item.id;
    row.setAttribute('aria-controls','entry-title');
    const pinned = item.id === state.pinned;
    const status = item.done ? text('Collected','تمّ الجمع') :
      item.within ? nearLabel : item.secret ? text('Hidden','مخفيّ') :
      pinned ? text('Tracked','قيد التتبّع') : stepLabel(item);
    row.classList.toggle('collected',item.done);
    row.innerHTML = icon(item.done ? 'seal' : item.secret ? 'secret' : pinned ? 'pin' : 'trail',21);
    row.append(element('span','',titleOf(item)), element('small','',status));
    return row;
  }
  function renderBook(item, message) {
    const region = dialog.querySelector('.journal-region');
    region.querySelector('.journal-sketch').innerHTML = landmark(state.index);
    region.querySelector('h3').textContent = state.region;
    region.querySelector('p').textContent = text('Local discoveries ', 'اكتشافات المنطقة ') + ratio(state.areaCount,state.items.length);
    showAlbum(false);
    entries.replaceChildren(...state.items.map(entryButton));
    showPage(item, message);
  }

  function showPage(item, message) {
    selected = item.id;
    revision = pageRevision();
    for (const row of entries.children) {
      if (row.dataset.entry === selected) row.setAttribute('aria-current','page');
      else row.removeAttribute('aria-current');
    }
    const heading = element('h3','',titleOf(item));
    heading.id = 'entry-title';
    heading.tabIndex = -1;
    const run = element('div','journal-actions');
    const status = element('p','journal-status');
    status.setAttribute('role','status');
    const category = item.secret ? text('Secret','سرّ') : text('Side quest','مهمة جانبية');
    const label = item.done ? text('Collected','تمّ الجمع') : item.secret ? '' : stepLabel(item);
    detail.replaceChildren(element('p','journal-kicker',[category,label].filter(Boolean).join(' · ')),heading);
    if (message && ![item.reward,item.action,item.clue].includes(message)) {
      const result = element('p','journal-receipt',message);
      result.id = 'journal-receipt';
      result.setAttribute('role','status');
      heading.setAttribute('aria-describedby',result.id);
      detail.append(result);
    }
    if (item.done) {
      const stamp = keepsake(item.slot,true);
      detail.append(stamp, element('h4','',item.artefact), element('p','journal-reward',item.reward));
      run.append(button(text('Continue exploring','تابع الاستكشاف'), () => dialog.close(), 'ink'));
      detail.append(run);
      return;
    }
    if (!item.secret) {
      if (!(item.within && item.puzzle)) {
        detail.append(element('p','journal-summary',item.step > 1 ? item.action : item.summary));
      }
      const site = element('p','journal-site');
      site.innerHTML = icon('pin',17);
      site.append(item.site + ' · ' + (item.within ? nearLabel : meters(item.distance)));
      detail.append(site);
    } else if (!item.within) {
      detail.append(element('p','journal-summary',text('Explore the area. An eye appears beside the journal when you get close.', 'تجوّل في المنطقة. تظهر علامة العين بجوار الدفتر عندما تقترب من السرّ.')));
    }
    if (item.clue && !(item.within && item.puzzle)) {
      const clue = element('p','journal-clue',item.clue);
      clue.id = 'entry-clue';
      const reveal = button('',() => displayClue(clue.hidden),'reveal-clue');
      reveal.setAttribute('aria-controls',clue.id);
      function displayClue(show) {
        clue.hidden = !show;
        reveal.setAttribute('aria-expanded',String(show));
        reveal.textContent = show ? text('Hide clue','أخفِ التلميح') : text('Read clue','اقرأ التلميح');
      }
      displayClue(Boolean(message));
      detail.append(reveal,clue);
    }

    function track(mode, label, primary = false) {
      const control = button(label, () => {
        const ok = actions.track(mode === 'clear' ? null : item.id, mode === 'guide');
        if (ok) dialog.close();
        else status.textContent = text('Could not track this quest.', 'تعذّر تتبّع المهمة.');
      },primary ? 'ink' : '');
      control.dataset.track = mode;
      run.append(control);
    }
    function discover(answer) {
      changing = true;
      let result;
      try { result = actions.discover(item.id, answer); }
      finally { changing = false; }
      if (!dialog.open) return;
      if (result.ok) {
        renderBook(result.item,result.message);
        focusEntry();
      } else {
        status.textContent = result.message || text('Try again.', 'حاول مرة أخرى.');
        status.scrollIntoView({block:'nearest'});
      }
    }
    const pinned = !item.secret && state.pinned === item.id;
    if (item.within) {
      if (item.puzzle) buildPuzzle(item,detail,run,status,discover);
      else {
        const act = button(item.action, () => discover([]),'ink');
        act.dataset.action = 'discover';
        run.append(act);
      }
    } else if (!item.secret) {
      if (pinned && state.blocked) {
        detail.append(element('p','journal-clue',text('The route is blocked. Use the compass to find another way.', 'المسار مغلق. استعن بالبوصلة للعثور على طريق آخر.')));
      }
      if (pinned && state.guided) track('stop',text('Stop guide','أوقف التوجيه'),true);
      else track('guide',text('Guide me','وجّهني'),true);
      if (!pinned) track('pin',text('Track on compass','تتبّع بالبوصلة'));
    }
    if (pinned) track('clear',text('Untrack','ألغِ التتبّع'));
    detail.append(run,status);
  }

  return { dialog, inspect, update };
}

// Only the simulation knows the answer. This page owns an unfinished attempt
// until the traveller closes the book or turns to another entry.
function buildPuzzle(item, detail, run, status, discover) {
  const { type, length, prompt, options } = item.puzzle;
  const panel = element('div','puzzle puzzle-' + type);
  const question = element('p','puzzle-prompt',prompt);
  question.id = 'puzzle-prompt';
  panel.setAttribute('role','group');
  panel.setAttribute('aria-labelledby',question.id);
  detail.append(question,panel);
  const answer = type === 'sequence' ? [] : [0,0,0];
  const submit = button(item.action, () => discover(answer.slice()), 'ink');
  submit.dataset.action = 'discover';
  run.append(submit);
  function changed(ready) {
    status.textContent = '';
    submit.disabled = !ready;
  }
  if (type === 'sequence') {
    const line = element('ol','sequence-line');
    line.setAttribute('aria-live','polite');
    line.setAttribute('aria-atomic','true');
    const keys = element('div','sequence-keys');
    const slots = Array.from({length}, () => element('li'));
    line.append(...slots);
    const undo = button(text('Undo','تراجع'), () => { answer.pop(); paint(); });
    const reset = button(text('Reset','ابدأ من جديد'), () => { answer.length = 0; paint(); });
    for (const [index,name] of options.entries()) {
      const key = button(name, () => {
        if (answer.length === length) return;
        answer.push(index);
        paint();
      });
      key.dataset.option = index;
      keys.append(key);
    }
    function paint() {
      const full = answer.length === length;
      changed(full);
      for (const control of [undo,reset]) control.setAttribute('aria-disabled',String(!answer.length));
      for (const key of keys.children) key.setAttribute('aria-disabled',String(full));
      slots.forEach((slot,i) => {
        slot.classList.toggle('set', i < answer.length);
        slot.textContent = options[answer[i]] ?? formatNumber(i + 1);
      });
    }
    panel.append(line,keys);
    run.append(undo,reset);
    paint();
  } else if (type === 'dials') {
    detail.insertBefore(element('p','puzzle-help',text('Turn each dial to set its sign.', 'أدر كل قرص لاختيار رمزه.')),panel);
    for (let i = 0; i < answer.length; i++) {
      const number = formatNumber(i + 1);
      const label = element('span');
      const disc = button('', () => turn(1));
      disc.dataset.dial = i;
      disc.append(element('small','',number), label);
      let turns = 0;
      function turn(step) {
        turns += step;
        answer[i] = (answer[i] + step + options.length) % options.length;
        label.textContent = options[answer[i]];
        disc.style.setProperty('--turn',turns / options.length + 'turn');
        disc.setAttribute('aria-label',text('Dial ','القرص ') + number + ' · ' + label.textContent);
        changed(true);
      }
      disc.addEventListener('keydown', event => {
        if (!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.key)) return;
        event.preventDefault();
        turn(event.key === 'ArrowUp' || event.key === 'ArrowRight' ? 1 : -1);
      });
      turn(0);
      panel.append(disc);
    }
  } else if (type === 'balance') {
    const left = element('p','balance-left');
    left.setAttribute('role','status');
    const pool = element('div','balance-pool');
    pool.setAttribute('aria-hidden','true');
    for (let i=0; i<length; i++) pool.append(element('i'));
    panel.append(left,pool);
    const rows = options.map((name,i) => {
      const row = element('div','balance-row');
      const count = element('bdi');
      const adjust = step => {
        if ((step < 0 && !answer[i]) || (step > 0 && !remaining())) return;
        answer[i] += step;
        paint();
      };
      const less = button('−', () => adjust(-1));
      const more = button('+', () => adjust(1));
      row.append(element('span','',name),less,count,more);
      panel.append(row);
      return { less, more, count, name };
    });
    function remaining() { return length - answer.reduce((sum, n) => sum + n,0); }
    function paint() {
      const amount = remaining();
      changed(!amount);
      left.textContent = text('Remaining ', 'المتبقّي ') + ratio(amount,length);
      [...pool.children].forEach((bead,i) => bead.classList.toggle('spent', i >= amount));
      rows.forEach(({less,more,count,name},i) => {
        count.textContent = formatNumber(answer[i]);
        const value = name + ' · ' + count.textContent;
        less.setAttribute('aria-label',text('Remove from ','أنقص من ') + value);
        more.setAttribute('aria-label',text('Add to ','أضف إلى ') + value);
        less.setAttribute('aria-disabled',String(!answer[i]));
        more.setAttribute('aria-disabled',String(!amount));
      });
    }
    paint();
  }
}
