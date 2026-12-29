/**
 * Gmail Auto Cleaner
 * Moves old junk mail to Trash once a week, inside your own Google account.
 *
 * HOW TO USE
 *   1. Choose "preview" at the top and click Run. Nothing is deleted.
 *   2. Read the list. If it looks right, choose "start" and click Run once.
 *   3. To switch it off, choose "stop" and click Run.
 *
 * Emails go to Trash, where Gmail keeps them for 30 days.
 * Free to use, at your own risk. See LICENSE.
 */

// ===== SETTINGS YOU CAN CHANGE =====

const SETTINGS = {
  // What to clean. Change off to on, or the number of days.
  promotions:  { on: true,  olderThanDays: 30 },
  social:      { on: false, olderThanDays: 30 },
  oldOtpCodes: { on: false, olderThanDays: 30 },

  // Senders you always want cleaned, for example:
  // list: ['newsletter@example.com', 'jobs.example.com']
  junkSenders: { on: false, olderThanDays: 30, list: [] },

  // Senders that are never deleted, for example: ['mybank.com']
  keepSenders: [],

  // Emails containing these words are never deleted.
  keepWords: [
    'tax invoice', 'invoice number', 'order id', 'booking id',
    'transaction id', 'PNR', 'receipt is attached',
  ],

  // Emails with these words in the subject are never deleted.
  keepSubjects: [
    'invoice', 'receipt', 'refund of', 'account statement',
    'order confirmed', 'order confirmation', 'booking confirmed',
    'booking confirmation', 'registration confirmed', 'offer letter',
    'your application', 'security alert', 'new device',
    'password reset', 'reset your password',
  ],

  // When to run: a day name, and an hour from 0 to 23.
  day: 'SUNDAY',
  hour: 3,
};

// Label an email with this in Gmail to keep it, and all mail from its sender.
const KEEP_LABEL = 'Keep';

// ===== THE THREE BUTTONS =====

/** Step 1: shows samples of what would be deleted. Deletes nothing. */
function preview() {
  keepLabel();
  const searches = buildSearches();
  if (!searches.length) {
    console.log('Everything is switched off in SETTINGS, so there is nothing to clean.');
    return;
  }
  searches.forEach(s => {
    console.log('--- ' + s.name + ' ---');
    const junk = GmailApp.search(s.query, 0, 30).filter(isJunk).slice(0, 10);
    if (!junk.length) console.log('Nothing found.');
    junk.forEach(t => console.log('WOULD DELETE: ' + t.getFirstMessageSubject()));
  });
  props().setProperty('previewed', JSON.stringify(SETTINGS));
  console.log('Nothing was deleted. If this list looks right, run "start".');
}

/** Step 2: switches the weekly cleaner on. Run it once. */
function start() {
  if (props().getProperty('previewed') !== JSON.stringify(SETTINGS)) {
    console.log('NOT STARTED. Please run "preview" first and check the list. ' +
      'You also need to do this after changing SETTINGS.');
    return;
  }
  stop();
  savePlace({ rule: 0, skipped: 0 });
  ScriptApp.newTrigger('cleanup').timeBased()
    .onWeekDay(ScriptApp.WeekDay[SETTINGS.day]).atHour(SETTINGS.hour).create();
  cleanup();
}

/** Switches the cleaner off. */
function stop() {
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
}

// ===== HOW IT WORKS (no need to change) =====

const MAX_RUN_MS = 4 * 60 * 1000; // Google stops scripts after 6 minutes
const CATCH_UP_HOURS = 2;         // wait between rounds while old mail is left

function cleanup() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return;
  // The next round is booked first, so a crash can't stop the clean-up.
  clearCatchUp();
  scheduleCatchUp();
  const began = Date.now();
  const place = loadPlace();
  let total = 0;
  try {
    const searches = buildSearches();
    for (; place.rule < searches.length; place.rule++, place.skipped = 0) {
      while (true) {
        if (Date.now() - began > MAX_RUN_MS) {
          savePlace(place);
          console.log('Moved ' + total + ' to Trash. More in ' + CATCH_UP_HOURS + ' hours.');
          return;
        }
        const found = GmailApp.search(searches[place.rule].query, place.skipped, 100);
        if (!found.length) break;
        const junk = found.filter(isJunk);
        if (junk.length) GmailApp.moveThreadsToTrash(junk);
        place.skipped += found.length - junk.length;
        total += junk.length;
      }
    }
    savePlace({ rule: 0, skipped: 0 });
    clearCatchUp();
    console.log('Moved ' + total + ' to Trash. All caught up until next week.');
  } catch (e) {
    savePlace(place);
    console.log('Moved ' + total + ' to Trash. Paused, will retry by itself: ' + e);
  } finally {
    lock.releaseLock();
  }
}

/** Continues a clean-up that ran out of time. */
function catchUp() {
  cleanup();
}

/** Only single emails are deleted. Conversations with replies are left alone. */
function isJunk(thread) {
  return thread.getMessageCount() === 1 &&
    !thread.hasStarredMessages() && !thread.isImportant();
}

function buildSearches() {
  const s = SETTINGS;
  const quoted = list => list.map(w => '"' + w + '"').join(' OR ');
  const keepers = [...s.keepSenders, ...learnedSenders()];

  let safe = ' -category:primary -is:starred -is:important -has:attachment -label:' + KEEP_LABEL;
  if (keepers.length) safe += ' -from:(' + keepers.join(' OR ') + ')';
  if (s.keepWords.length) safe += ' -(' + quoted(s.keepWords) + ')';
  if (s.keepSubjects.length) safe += ' -subject:(' + quoted(s.keepSubjects) + ')';

  const rules = [];
  const add = (name, setting, search) => {
    if (setting.on) {
      rules.push({ name, query: search + ' older_than:' + setting.olderThanDays + 'd' + safe });
    }
  };
  add('Promotions', s.promotions, 'category:promotions');
  add('Social', s.social, 'category:social');
  add('Old OTP codes', s.oldOtpCodes,
    'subject:(OTP OR "verification code" OR "one time password")');
  if (s.junkSenders.list.length) {
    add('Junk senders', s.junkSenders, 'from:(' + s.junkSenders.list.join(' OR ') + ')');
  }
  return rules;
}

/** Finds the senders of every email labelled "Keep". */
function learnedSenders() {
  const threads = keepLabel().getThreads(0, 100);
  if (!threads.length) return [];
  const senders = new Set();
  GmailApp.getMessagesForThreads(threads).forEach(messages =>
    messages.forEach(m => {
      const match = m.getFrom().match(/[^\s<>"]+@[^\s<>"]+/);
      if (match) senders.add(match[0].toLowerCase());
    }));
  return [...senders];
}

function keepLabel() {
  return GmailApp.getUserLabelByName(KEEP_LABEL) || GmailApp.createLabel(KEEP_LABEL);
}

function props() {
  return PropertiesService.getScriptProperties();
}

function savePlace(place) {
  props().setProperty('place', JSON.stringify(place));
}

function loadPlace() {
  const saved = props().getProperty('place');
  return saved ? JSON.parse(saved) : { rule: 0, skipped: 0 };
}

function scheduleCatchUp() {
  ScriptApp.newTrigger('catchUp').timeBased().after(CATCH_UP_HOURS * 60 * 60 * 1000).create();
}

function clearCatchUp() {
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === 'catchUp')
    .forEach(t => ScriptApp.deleteTrigger(t));
}
