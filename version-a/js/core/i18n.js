import { PL, PL_PATTERNS } from './i18n-pl.js';

// Direction resolution and interface language.
// A course stores one pair of languages: source (English) -> target (Russian or Polish).
// settings.direction picks which one is the base (native / interface) language and which
// one the learner is studying:
//   en-ru  = English base, learning Russian
//   ru-en  = Russian base, learning English
//   en-pl  = English base, learning Polish
//   pl-en  = Polish base, learning English

/** True when the direction ends in -en, i.e. the learner studies English from the course language. */
export function isReverseDirection(direction) {
  return /-en$/i.test(String(direction || ''));
}

/** Map legacy and current direction values to "<sourceCode>-<targetCode>" for this course. */
export function normalizeDirection(value, data) {
  const source = String(data?.meta?.sourceLanguage?.code || 'en').toLowerCase();
  const target = String(data?.meta?.targetLanguage?.code || 'ru').toLowerCase();
  const raw = String(value || '').toLowerCase();
  const forward = `${source}-${target}`;
  const reverse = `${target}-${source}`;
  if (raw === forward) return forward;
  if (raw === reverse) return reverse;
  // Older builds stored en-ru / ru-en for every course.
  if (raw === 'en-ru') return forward;
  if (raw === 'ru-en') return reverse;
  return forward;
}

/** Language roles for the active direction. base = native/interface, learning = studied language. */
export function resolveDirection(data, direction) {
  const source = data.meta.sourceLanguage;
  const target = data.meta.targetLanguage;
  const reverse = isReverseDirection(direction);
  const base = reverse ? target : source;
  const learning = reverse ? source : target;
  return {
    reverse,
    base,
    learning,
    locale: base.code === 'ru' ? 'ru' : base.code === 'pl' ? 'pl' : 'en',
    forwardValue: `${String(source.code).toLowerCase()}-${String(target.code).toLowerCase()}`,
    reverseValue: `${String(target.code).toLowerCase()}-${String(source.code).toLowerCase()}`
  };
}

const RU_LANGUAGES = {
  en: { label: 'Английский', name: 'английский', genitive: 'английского языка', nativeName: 'English' },
  ru: { label: 'Русский', name: 'русский', genitive: 'русского языка', nativeName: 'Русский язык' },
  pl: { label: 'Польский', name: 'польский', genitive: 'польского языка', nativeName: 'Polski' }
};

const PL_LANGUAGES = {
  en: { label: 'Angielski', plain: 'angielski', name: 'angielskiego', genitive: 'angielskiego', nativeName: 'English' },
  ru: { label: 'Rosyjski', plain: 'rosyjski', name: 'rosyjskiego', genitive: 'rosyjskiego', nativeName: 'Русский язык' },
  pl: { label: 'Polski', plain: 'polski', name: 'polskiego', genitive: 'polskiego', nativeName: 'Polski' }
};

/** Localized name of a language object from meta. form: label | name | genitive | nativeName. */
export function languageName(lang, locale = 'en', form = 'label') {
  if (!lang) return '';
  if (locale === 'ru' && RU_LANGUAGES[lang.code]?.[form]) return RU_LANGUAGES[lang.code][form];
  if (locale === 'pl' && PL_LANGUAGES[lang.code]?.[form]) return PL_LANGUAGES[lang.code][form];
  if (form === 'nativeName') return lang.nativeName || lang.name || lang.code;
  if (form === 'genitive') return lang.name || lang.code;
  if (form === 'name') return String(lang.name || lang.code).toLowerCase();
  return lang.name || lang.code;
}

/** Interface strings for Russian-native learners. Keys are the English source strings. */
const RU = {
  // Shell, navigation, settings
  'Dashboard': 'Главная',
  'Learn': 'Обучение',
  'Lesson': 'Урок',
  'Flashcards': 'Карточки',
  'Practice': 'Практика',
  'Alphabet': 'Алфавит',
  'Grammar': 'Грамматика',
  'Progress': 'Прогресс',
  'Placement': 'Тест уровня',
  'Reading': 'Чтение',
  'Writing': 'Письмо',
  'Speaking': 'Устная речь',
  'Listening': 'Аудирование',
  'Distinguish': 'Различение языков',
  'Dictionary': 'Словарь',
  'Simple Mode': 'Простой режим',
  'Course': 'Курс',
  'Skills': 'Навыки',
  'Reference': 'Справочник',
  'Current level': 'Текущий уровень',
  'lessons complete': 'уроков пройдено',
  'Offline-ready': 'Работает офлайн',
  'Study': 'Учёба',
  'Simple': 'Простой',
  'Stress': 'Ударения',
  'Translit': 'Транслит',
  'Offline HTML': 'Офлайн HTML',
  'Switch between Study Mode and Simple Mode': 'Переключить режим учёбы и простой режим',
  'Switch learning and translation direction': 'Переключить направление обучения и перевода',
  'Show or hide stress marks across the course': 'Показать или скрыть знаки ударения в курсе',
  'Show or hide transliteration across the course': 'Показать или скрыть транслитерацию в курсе',
  'Download this app as one HTML file that works offline': 'Скачать приложение одним HTML-файлом для работы офлайн',
  'Online': 'В сети',
  'Offline': 'Офлайн',
  'Skip to main content': 'Перейти к основному содержанию',
  'Open navigation': 'Открыть меню',
  'Close navigation': 'Закрыть меню',
  'Main navigation': 'Основное меню',
  'Settings': 'Настройки',
  'Open settings': 'Открыть настройки',
  'Close dialog': 'Закрыть окно',
  'Display': 'Отображение',
  'Stress marks': 'Знаки ударения',
  'Show acute accents on target-language words: молоко́ becomes молоко when off.': 'Показывать знаки ударения в изучаемых словах: молоко́ превращается в молоко, если выключить.',
  'Transliteration': 'Транслитерация',
  'Show the romanised reading under target-language text.': 'Показывать латинскую запись под текстом на изучаемом языке.',
  'Theme': 'Тема',
  'Switch between light, dark, or your system setting.': 'Светлая, тёмная тема или тема системы.',
  'Light': 'Светлая',
  'Dark': 'Тёмная',
  'System': 'Системная',
  'Daily XP goal': 'Дневная цель XP',
  'Used for the ring on your dashboard.': 'Показывается в кольце на главной странице.',
  'Audio': 'Звук',
  'Pronunciation audio': 'Озвучка произношения',
  'Use your browser’s speech voices. If a suitable offline voice is missing, the app tells you and transliteration stays visible.': 'Использует голоса браузера. Если подходящего голоса нет, приложение сообщит об этом, а транслитерация останется видимой.',
  'Interface tones': 'Звуки интерфейса',
  'Play short synthetic chimes for correct, incorrect and reveal feedback. Generated with the Web Audio API and works offline.': 'Короткие звуки при верном, неверном ответе и показе ответа. Создаются через Web Audio API и работают офлайн.',
  'Speech rate': 'Скорость речи',
  'Playback speed for words, dictation and dialogues. From 0.5× (slowest) to 1.0× (natural).': 'Скорость воспроизведения слов, диктантов и диалогов. От 0,5× (медленно) до 1,0× (обычно).',
  'Interface': 'Интерфейс',
  'Mode': 'Режим',
  'Study Mode shows the full course. Simple Mode shows large everyday phrases.': 'В режиме учёбы открыт весь курс. В простом режиме — крупные бытовые фразы.',
  'Direction': 'Направление',
  '{base} to {learning} or back.': '{base} → {learning} или обратно.',
  'step by step': 'шаг за шагом',
  'Russian': 'Русский',
  'Polish': 'Польский',
  'Language course': 'Языковой курс',
  'Switch the target language. Each course keeps its own progress on this device.': 'Смените язык курса. Прогресс каждого курса хранится отдельно на этом устройстве.',
  'You are learning <strong>{learning}</strong> from <strong>{base}</strong> with the <strong>{name}</strong> engine. Curriculum version {version} · App {app}.': 'Вы изучаете <strong>{learning}</strong> с <strong>{base}</strong> с помощью движка <strong>{name}</strong>. Версия курса {version} · Приложение {app}.',
  'Progress & backups': 'Прогресс и резервные копии',
  'Open alphabet guide': 'Открыть алфавит',
  'Settings save automatically on this device.': 'Настройки сохраняются на этом устройстве автоматически.',
  'This standalone build works fully offline.': 'Эта автономная сборка полностью работает офлайн.',
  'The app works offline after the first visit.': 'Приложение работает офлайн после первого открытия.',
  'Stress marks shown.': 'Знаки ударения включены.',
  'Stress marks hidden.': 'Знаки ударения выключены.',
  'Transliteration shown.': 'Транслитерация включена.',
  'Transliteration hidden.': 'Транслитерация выключена.',
  'Simple Mode.': 'Простой режим.',
  'Study Mode.': 'Режим учёбы.',
  '{from} to {to}.': '{from} → {to}.',
  'You are offline.': 'Нет подключения к сети.',
  'Back online. Speech recognition is available again where your browser supports it.': 'Сеть снова доступна. Распознавание речи работает там, где его поддерживает браузер.',
  'You are offline. Local features continue to work.': 'Вы офлайн. Локальные функции продолжают работать.',
  'Offline: local lessons, trainers, dictionary and progress still work.': 'Офлайн: уроки, тренажёры, словарь и прогресс продолжают работать.',
  'Online: speech recognition can run where the browser supports it.': 'В сети: распознавание речи работает там, где его поддерживает браузер.',
  'Lessons, flashcards, trainers, the dictionary and progress keep working. Speech recognition pauses where it needs a network; the Speaking self-check stays available.': 'Уроки, карточки, тренажёры, словарь и прогресс продолжают работать. Распознавание речи ждёт сеть; самопроверка в разделе «Устная речь» доступна.',
  'Offline copy downloaded. Open the file any time, even without a network.': 'Офлайн-копия скачана. Файл можно открыть в любое время без сети.',
  'Could not create the offline copy here. Open Version B from the repository instead.': 'Не удалось создать офлайн-копию. Откройте Version B из репозитория.',
  'The course could not load': 'Не удалось загрузить курс',
  'Check that the data files are present and reload the page.': 'Проверьте, что файлы данных на месте, и обновите страницу.',
  'Version A loads its curriculum from separate JSON files, and browsers block that on a double-clicked file. Use Version B for a single-file experience, or serve this folder with a local web server.': 'Version A загружает курс из отдельных JSON-файлов, и браузер блокирует это при открытии файла двойным щелчком. Используйте Version B для одного файла или откройте папку через локальный веб-сервер.',
  'Unknown loading error': 'Неизвестная ошибка загрузки',
  'Mastery overview': 'Мастерство',
  'Strong': 'Уверенно',
  'Solid': 'Хорошо',
  'Developing': 'Развивается',
  'Starting': 'Начало',
  'Not started': 'Не начато',

  // Dashboard
  'Your next step is ready: <strong>{title}</strong> in <strong>{level}</strong>.': 'Следующий шаг: <strong>{title}</strong> — <strong>{level}</strong>.',
  'Every lesson is complete. Keep your {language} fresh with reviews and practice.': 'Все уроки пройдены. Поддерживайте {language} повторением и практикой.',
  'Start lesson': 'Начать урок',
  'Continue lesson': 'Продолжить урок',
  'Review cards': 'Повторить карточки',
  'Retake placement': 'Пройти тест снова',
  'Find your level': 'Узнать свой уровень',
  "Today's goal": 'Цель на сегодня',
  'Daily goal complete — {cheer}': 'Дневная цель выполнена — {cheer}',
  '{percent}% of today\'s goal': 'Выполнено {percent}% дневной цели',
  '{percent}% of today\'s {goal} XP goal complete': 'Цель дня: {goal} XP, выполнено {percent}%',
  'Your learning snapshot': 'Ваша статистика',
  'day streak': 'дней подряд',
  'total XP': 'всего XP',
  'card due': 'карточка к повторению',
  'cards due': 'карточек к повторению',
  'Five skill pillars': 'Пять навыков',
  'Read · Write · Speak · Listen · Distinguish': 'Чтение · Письмо · Речь · Аудирование · Различение',
  'Read': 'Чтение',
  'Write': 'Письмо',
  'Speak': 'Речь',
  'Listen': 'Аудирование',
  'Up next': 'Далее',
  'Preview': 'Предпросмотр',
  'min': 'мин',
  '{count} cards': 'Карточек: {count}',
  '{count} tasks': 'Заданий: {count}',
  'Spaced repetition': 'Интервальное повторение',
  'Review queue': 'Очередь повторения',
  'card is ready': 'карточка готова к повторению',
  'cards are ready': 'карточек готовы к повторению',
  'Short reviews keep words in long-term memory.': 'Короткое повторение помогает словам остаться в памяти.',
  'Review now': 'Повторить сейчас',
  'Your review deck is empty': 'Колода повторения пуста',
  'Finish a lesson and its words and phrases will be added here automatically.': 'Пройдите урок — его слова и фразы появятся здесь автоматически.',
  'Open flashcards': 'Открыть карточки',
  'All caught up': 'Всё повторено',
  'Next review {when}.': 'Следующее повторение {when}.',
  'No reviews are scheduled right now.': 'Сейчас повторений не запланировано.',
  'You can still study new cards.': 'Можно учить новые карточки.',
  'Study ahead': 'Учить вперёд',
  'Word of the day': 'Слово дня',
  'One word richer': 'Ещё одно слово',
  'Hear the word of the day': 'Прослушать слово дня',
  'Your path': 'Ваш путь',
  'From first words to mastery': 'От первых слов до мастерства',
  'Open course': 'Открыть курс',
  'Complete a level to unlock the next one on your path. Every level stays open if you want to explore ahead.': 'Пройдите уровень, чтобы открыть следующий на своём пути. Любой уровень остаётся открытым, если хотите забежать вперёд.',
  'Placement check: recommended level {level}': 'Тест уровня: рекомендуемый уровень {level}',
  'Not sure where to begin?': 'Не знаете, с чего начать?',
  'You answered {score} of {total} questions. You can retake the check whenever you like, or change your level in Learn.': 'Вы ответили на {score} из {total} вопросов. Тест можно пройти снова в любой момент или сменить уровень в разделе «Обучение».',
  'Take a six-minute placement check, or pick a level manually. You can change it at any time.': 'Пройдите тест уровня за шесть минут или выберите уровень вручную. Его можно сменить в любой момент.',
  'View placement': 'Открыть тест',
  'Check my level': 'Проверить уровень',
  'You have completed the whole course': 'Вы прошли весь курс',
  'Keep the language alive: review due cards, try mixed practice, or revisit any lesson.': 'Поддерживайте язык: повторяйте карточки, проходите смешанную практику или возвращайтесь к урокам.',
  'Mixed practice': 'Смешанная практика',

  // Course page
  'Your {language} course': 'Курс {language}',
  'Six CEFR levels, two modules per level, four focused lessons each. Follow the recommended path, or explore any level freely.': 'Шесть уровней CEFR, два модуля на уровень и четыре урока в каждом. Идите по рекомендуемому пути или свободно выбирайте любой уровень.',
  'Placement check': 'Тест уровня',
  'CEFR levels': 'Уровни CEFR',
  'Recommended': 'Рекомендуется',
  'Review': 'Повторить',
  'Start': 'Начать',
  'Open': 'Открыть',
  '{solved}/{total} solved': 'Решено {solved}/{total}',
  'Module · {done}/{total} complete': 'Модуль · {done}/{total} пройдено',
  'Complete': 'Пройдено',
  'Ahead of your path · open to explore': 'Впереди программы · открыто для изучения',
  'Unlocked': 'Открыто',
  'Level complete': 'Уровень пройден',
  '{percent}% of this level · {solved}/{total} exercises solved': 'Пройдено {percent}% уровня · решено {solved}/{total} упражнений',
  'Make this my level': 'Сделать моим уровнем',
  'Unlock and study at this level': 'Открыть и учиться на этом уровне',
  'You are studying here': 'Вы учитесь здесь',
  'Free exploration is on.': 'Свободное изучение включено.',
  'This level unlocks on your path when you finish the level before it. You can still open any lesson now; making it your level unlocks it permanently.': 'Этот уровень откроется на вашем пути после прохождения предыдущего. Любой урок доступен уже сейчас; если сделать уровень основным, он откроется навсегда.',
  '{level} is now your active level.': '{level} — теперь ваш основной уровень.',

  // Lesson
  'Hear: {text}': 'Прослушать: {text}',
  'Hear pronunciation': 'Прослушать произношение',
  'Word': 'Слово',
  'Phrase': 'Фраза',
  'Tip': 'Совет',
  'Tip:': 'Совет:',
  'Lesson complete': 'Урок пройден',
  '{cheer}! You finished “{title}”.': '{cheer}! Вы завершили урок «{title}».',
  'All {count} exercises are solved. {cards} cards from this lesson are now in your spaced-repetition deck.': 'Решены все упражнения ({count}). Карточек из этого урока в колоде повторения: {cards}.',
  'Next lesson: {title}': 'Следующий урок: {title}',
  'Back to course': 'Назад к курсу',
  'Lesson not found': 'Урок не найден',
  'That lesson does not exist in this course. Choose another lesson from the course page.': 'Такого урока нет в этом курсе. Выберите другой урок на странице курса.',
  'Back to Learn': 'Назад к обучению',
  '{done} of {total} exercises solved': 'Решено {done} из {total} упражнений',
  '{words} words · {phrases} phrases': 'Слов: {words} · Фраз: {phrases}',
  '{count} grammar spotlights': 'Грамматических заметок: {count}',
  'Your goal': 'Ваша цель',
  'Go to practice': 'К упражнениям',
  'Words to keep': 'Слова для запоминания',
  'Tap the speaker on any card to hear it. Stress marks and transliteration can be switched from the top bar.': 'Нажмите на значок звука на карточке, чтобы услышать слово. Ударения и транслитерацию можно переключить на верхней панели.',
  'Phrases that stick': 'Фразы, которые запоминаются',
  'Whole phrases are easier to remember than single words. Use these as ready-made building blocks.': 'Целые фразы запоминаются легче отдельных слов. Используйте их как готовые блоки речи.',
  'Grammar spotlight': 'Грамматика',
  'Notice the pattern, read the examples, then try it yourself below.': 'Заметьте закономерность, прочитайте примеры и попробуйте сами ниже.',
  'Open the visual grammar guide': 'Открыть наглядный справочник грамматики',
  'Answer each exercise to finish the lesson. Mistakes are fine: read the feedback and try again. The lesson is complete when every exercise shows a check.': 'Выполните все упражнения, чтобы завершить урок. Ошибаться не страшно: прочитайте пояснение и попробуйте снова. Урок завершён, когда у всех упражнений появится галочка.',
  'Back to {level} course': 'Назад к курсу {level}',
  'Grammar guide': 'Грамматика',
  'Lesson complete! +20 XP · {level} {title} unlocked on your path.': 'Урок пройден! +20 XP · На пути открыт уровень {level} {title}.',
  'Lesson complete! +20 XP bonus added.': 'Урок пройден! Начислено +20 XP.',

  // Exercises
  'Choose': 'Выбор',
  'Fill the gap': 'Пропуск',
  'Build the sentence': 'Составить предложение',
  'Correct.': 'Верно.',
  'Not quite.': 'Не совсем.',
  'Solved.': 'Решено.',
  'Solved': 'Решено',
  'Not quite. Try another option.': 'Не совсем. Попробуйте другой вариант.',
  'Answer options': 'Варианты ответа',
  'Check answer': 'Проверить ответ',
  'Hint:': 'Подсказка:',
  'Your answer': 'Ваш ответ',
  'Type an answer first.': 'Сначала введите ответ.',
  'Not quite. Check the form and try again.': 'Не совсем. Проверьте форму слова и попробуйте снова.',
  'Your sentence': 'Ваше предложение',
  'Word bank': 'Банк слов',
  'Clear': 'Очистить',
  'Check sentence': 'Проверить предложение',
  'Remove from sentence': 'Убрать из предложения',
  'Not quite. Move a tile and try again.': 'Не совсем. Переставьте слово и попробуйте снова.',
  'This exercise type is not supported yet.': 'Этот тип упражнения пока не поддерживается.',

  // Practice
  'Mixed challenge': 'Смешанное задание',
  'A bit of everything: choose, fill the gap, and build sentences.': 'Всё понемногу: выбор ответа, пропуски и сборка предложений.',
  'Sentence builder': 'Сборка предложений',
  'Put words in order and practise Russian word order and punctuation.': 'Расставьте слова по порядку и потренируйте порядок слов и пунктуацию.',
  'Case & form drills': 'Падежи и формы',
  'Complete sentences with the right case, ending, or preposition.': 'Дополните предложения правильным падежом, окончанием или предлогом.',
  'Comprehension quiz': 'Проверка понимания',
  'Read short texts and choose the best answer, with full explanations.': 'Прочитайте короткие тексты и выберите лучший ответ — с полными пояснениями.',
  'No exercises match that choice. Pick another scope or mode.': 'Нет упражнений для этого выбора. Выберите другой охват или режим.',
  'all levels': 'все уровни',
  'All levels': 'Все уровни',
  '{count} exercises in {scope}': 'Упражнений: {count} · {scope}',
  'Practice lab': 'Практика',
  'Active practice, instant feedback': 'Активная практика с мгновенной проверкой',
  'Six-question sessions drawn from the whole course. Every answer comes with a short explanation, so a mistake becomes a lesson.': 'Сессии из шести вопросов по всему курсу. К каждому ответу есть короткое пояснение, так что ошибка становится уроком.',
  'Review flashcards': 'Повторить карточки',
  'Practice scope': 'Охват практики',
  'session completed': 'сессия пройдена',
  'sessions completed': 'сессий пройдено',
  'best {percent}%': 'лучший результат {percent}%',
  'Practice modes': 'Режимы практики',
  'How scoring works': 'Как начисляется опыт',
  'You earn +2 XP for each exercise you get right on the first try, and +5 XP for finishing a session. You can retry a wrong answer until it is correct; the explanation stays visible so you can learn from it.': 'Вы получаете +2 XP за каждое упражнение, решённое с первой попытки, и +5 XP за завершение сессии. Неверный ответ можно исправить; пояснение остаётся на экране.',
  'End session': 'Завершить сессию',
  'Exercise {number} of {total}': 'Упражнение {number} из {total}',
  'From “{title}”': 'Из урока «{title}»',
  '{count} first-try correct': 'Верно с первой попытки: {count}',
  'See my results': 'Посмотреть результат',
  'Continue': 'Продолжить',
  'Practice complete': 'Практика завершена',
  '{percent}% first-try accuracy': 'Точность с первой попытки: {percent}%',
  '{praise}! You are ready for a harder round.': '{praise}! Вы готовы к более сложному раунду.',
  '{praise}! Review the explanations and try another round.': '{praise}! Изучите пояснения и попробуйте ещё раз.',
  'Good effort. Read the feedback slowly, then try these ideas again.': 'Хорошая попытка. Прочитайте отзыв не спеша и попробуйте снова.',
  'first-try correct': 'верно с первой попытки',
  'of {total} solved': 'из {total} решено',
  'XP earned': 'Получено XP',
  'Another {mode} round': 'Ещё раунд: {mode}',
  'Choose another mode': 'Выбрать другой режим',

  // Flashcards
  'Again': 'Снова',
  'Hard': 'Трудно',
  'Good': 'Хорошо',
  'Easy': 'Легко',
  'No cards in that queue. Try another mode or filter.': 'В этой очереди нет карточек. Выберите другой режим или фильтр.',
  'Flashcards that remember for you': 'Карточки, которые помнят за вас',
  'Each card is scheduled at the moment you are about to forget it. Rate your recall honestly: the algorithm adapts the next review to you.': 'Каждая карточка показывается тогда, когда вы вот-вот её забудете. Оценивайте ответ честно: алгоритм подстроит следующее повторение под вас.',
  'Add cards from a lesson': 'Добавить карточки из урока',
  'Deck overview': 'Обзор колоды',
  'due now': 'к повторению',
  'new available': 'новых доступно',
  'in your deck': 'в колоде',
  'Deck scope': 'Охват колоды',
  'Card direction': 'Направление карточек',
  'Next scheduled review {when}.': 'Следующее повторение: {when}.',
  'Study modes': 'Режимы изучения',
  'Smart review': 'Умное повторение',
  'Due cards first, then new cards to fill the session.': 'Сначала карточки к повторению, затем новые, чтобы заполнить сессию.',
  'Due only': 'Только к повторению',
  'Review only cards whose interval has come round.': 'Повторяйте только карточки, у которых подошёл срок.',
  'New cards': 'Новые карточки',
  'Meet fresh vocabulary before it is scheduled.': 'Познакомьтесь с новыми словами до их постановки в расписание.',
  'cards': 'карточек',
  'due': 'к повторению',
  'new': 'новых',
  'Cards are added automatically when you complete a lesson. You can also study new cards from any level at any time. Use {reveal} to reveal and {rate} to rate cards.': 'Карточки добавляются автоматически после прохождения урока. Новые карточки любого уровня доступны в любое время. Используйте {reveal} для показа ответа и {rate} для оценки карточки.',
  'Translate into {language}': 'Переведите на {language}',
  'What does this mean?': 'Что это значит?',
  'Answer': 'Ответ',
  'Meaning': 'Значение',
  'Vocabulary': 'Слово',
  'Card {number} of {total}': 'Карточка {number} из {total}',
  'Rate how well you remembered': 'Оцените, насколько хорошо вы вспомнили',
  'Rate how easy it was to recall the answer. <strong>Again</strong> brings the card back in 10 minutes.': 'Оцените, как легко удалось вспомнить ответ. <strong>Снова</strong> вернёт карточку через 10 минут.',
  'Reviewing': 'Повторение:',
  'New cards appear from the first lesson in scope.': 'Новые карточки берутся из первого урока выбранного охвата.',
  'current level': 'текущий уровень',
  'ahead': 'впереди',
  'Your data stays yours': 'Ваши данные остаются у вас',
  'Show answer': 'Показать ответ',
  'or press {key}': 'или нажмите {key}',
  'Session complete': 'Сессия завершена',
  'Good work!': 'Хорошая работа!',
  'You reviewed {total} cards and earned {xp} XP. {remembered} felt solid; the rest will return sooner.': 'Вы повторили карточек: {total}, и получили {xp} XP. Уверенно вспомнили: {remembered}. Остальные вернутся раньше.',
  'Back to deck': 'Назад к колоде',
  'Try mixed practice': 'Смешанная практика',

  // Simple Mode
  'Show card': 'Карточка',
  'Close card': 'Закрыть карточку',
  'Simple Mode is empty': 'Простой режим пуст',
  'Add phrases to skills.json to populate it.': 'Добавьте фразы в skills.json.',
  'Tap to speak and show': 'Нажмите, чтобы услышать и показать',
  'Large phrases for everyday use. Tap any card to hear it and to show a full-screen card.': 'Крупные фразы на каждый день. Нажмите на карточку, чтобы услышать фразу и открыть её во весь экран.',
  'Voice lookup': 'Голосовой поиск',
  'Listening…': 'Слушаю…',
  'Tap the microphone and say a phrase.': 'Нажмите на микрофон и скажите фразу.',
  'Voice lookup needs a browser with speech recognition and a connection. Use the categories below.': 'Для голосового поиска нужны распознавание речи в браузере и подключение к сети. Используйте категории ниже.',
  'Phrase categories': 'Категории фраз',
  'Found a matching phrase.': 'Найдена подходящая фраза.',
  'No matching phrase found. Try the categories below.': 'Подходящая фраза не найдена. Попробуйте категории ниже.',
  'Voice lookup stopped.': 'Голосовой поиск остановлен.',

  // Progress
  'Your {language}, in numbers': '{language} в цифрах',
  'Everything here is stored only on this device. Watch your streak grow, see which level is strongest, and back up your progress whenever you like.': 'Всё хранится только на этом устройстве. Следите за серией дней, смотрите, какой уровень даётся лучше, и делайте резервную копию в любой момент.',
  'Continue {level}': 'Продолжить {level}',
  'Progress totals': 'Итоги прогресса',
  'day streak · best {best}': 'дней подряд · лучший результат {best}',
  'first-try accuracy': 'точность с первой попытки',
  'Level mastery': 'Освоение уровней',
  'Your path through the CEFR levels': 'Ваш путь по уровням CEFR',
  'Review deck': 'Колода повторения',
  'cards in deck': 'карточек в колоде',
  'reviews done': 'повторений сделано',
  '{count} new cards are available to study ahead. Reviews count {reviews} in total.': 'Доступно новых карточек: {count}. Всего повторений: {reviews}.',
  'Skill pillars': 'Навыки',
  'Mastery across five competencies': 'Мастерство по пяти навыкам',
  '{percent}% overall · {label}': 'Общий уровень: {percent}% · {label}',
  '{correct}/{attempts} correct · {accuracy}% accuracy · {label}': 'Верно: {correct}/{attempts} · точность {accuracy}% · {label}',
  'No answers yet · open the trainer': 'Пока нет ответов · откройте тренажёр',
  'Mastery combines accuracy with coverage: each pillar fills as you answer up to 12 trainer questions. Speaking includes speech-recognition attempts and saved offline self-checks. Progress and mastery are stored only on this device and travel with JSON backups.': 'Мастерство зависит от точности и охвата: навык заполняется по мере ответов на вопросы тренажёра (до 12). Устная речь учитывает распознавание и сохранённые офлайн-самопроверки. Прогресс и мастерство хранятся только на этом устройстве и переносятся в JSON-копиях.',
  'Consistency': 'Регулярность',
  'Last 28 days': 'Последние 28 дней',
  '{count} active days': 'Активных дней: {count}',
  'You practised today. Keep it going!': 'Вы занимались сегодня. Продолжайте!',
  'One exercise today keeps your streak alive.': 'Одно упражнение сегодня сохранит вашу серию.',
  'Activity over the last 28 days: {days} active days': 'Активность за последние 28 дней: активных дней — {days}',
  'Each column is a week': 'Каждый столбец — неделя',
  'Less': 'Меньше',
  'More': 'Больше',
  'Backup & restore': 'Резервная копия и восстановление',
  "Progress lives in this browser's local storage. Export a JSON backup before changing device or clearing browser data. Importing a backup replaces the progress on this device.": 'Прогресс хранится в локальном хранилище этого браузера. Экспортируйте JSON-копию перед сменой устройства или очисткой данных браузера. Импорт копии заменит прогресс на этом устройстве.',
  'Export progress': 'Экспортировать прогресс',
  'Import backup': 'Импортировать копию',
  'Reset all progress': 'Сбросить весь прогресс',
  'Progress backup downloaded ({date}).': 'Резервная копия скачана ({date}).',
  'Could not create the backup file in this browser.': 'Не удалось создать файл резервной копии в этом браузере.',
  'Backup imported. Your progress has been restored.': 'Копия импортирована. Прогресс восстановлен.',
  'Could not import that backup.': 'Не удалось импортировать эту копию.',
  'Reset all progress?': 'Сбросить весь прогресс?',
  'This permanently erases your XP, streak, lesson answers, review schedule, and settings on this device. Export a backup first if you might want them back.': 'Это навсегда удалит XP, серию дней, ответы в уроках, расписание повторений и настройки на этом устройстве. Сначала экспортируйте копию, если хотите сохранить данные.',
  'Keep my progress': 'Сохранить прогресс',
  'Reset everything': 'Сбросить всё',
  'All progress was reset.': 'Весь прогресс сброшен.',

  // Skill trainer pages (localized through translateDom for Russian base)
  'Reading · Read': 'Чтение',
  'Read in Russian': 'Читайте по-русски',
  'Read at your level. Click any underlined word to inspect it, hear it, and add it to your mental dictionary. Toggle stress marks and transliteration in the top bar.': 'Читайте тексты своего уровня. Нажмите на подчёркнутое слово, чтобы посмотреть его значение, услышать произношение и запомнить. Знаки ударения и транслитерацию можно включить в верхней панели.',
  'Alphabet guide': 'Алфавит',
  'Show translation': 'Показать перевод',
  'Hide translation': 'Скрыть перевод',
  'Click any underlined word in the passage to see its meaning, IPA and a note on its form.': 'Нажмите на подчёркнутое слово в тексте, чтобы увидеть значение, транскрипцию IPA и пояснение к форме.',
  'Check understanding': 'Проверить понимание',
  'Questions on “{title}”': 'Вопросы к тексту «{title}»',
  'Inspect a word': 'Разобрать слово',
  'Tap any dotted word in the passage, or pick one below, to see its meaning, IPA and a short usage note.': 'Нажмите на слово в тексте или выберите его ниже, чтобы увидеть значение, IPA и короткое пояснение.',
  'Reading tip': 'Совет по чтению',
  'Read the passage once for gist before inspecting words. On a second pass, click the words you could not guess from context. Stress marks and transliteration can be toggled in the top bar.': 'Сначала прочитайте текст целиком, чтобы понять общий смысл. При втором чтении нажимайте на слова, которые не удалось угадать по контексту. Ударения и транслитерацию можно переключить в верхней панели.',
  'Write in Russian': 'Пишите по-русски',
  'Review letters': 'Повторение букв',
  'ЙЦУКЕН keyboard': 'Клавиатура ЙЦУКЕН',
  'Spelling drills': 'Тренировка правописания',
  'Sentence building': 'Сборка предложений',
  'Virtual Russian keyboard': 'Экранная русская клавиатура',
  'Type:': 'Введите:',
  'Type with the on-screen ЙЦУКЕН keyboard or your physical keyboard. The highlighted hint shows which physical key produces each Russian letter.': 'Печатайте на экранной клавиатуре ЙЦУКЕН или на обычной клавиатуре. Подсказка показывает, какая клавиша вводит каждую русскую букву.',
  'Use the on-screen keys or your physical keyboard. Each key shows the US-layout key that produces it: for example Q types й, F types а.': 'Используйте экранные клавиши или обычную клавиатуру. На каждой клавише показана клавиша американской раскладки, которая её вводит: например, Q вводит й, F вводит а.',
  'Check': 'Проверить',
  'Next word': 'Следующее слово',
  'On-screen keyboard': 'Экранная клавиатура',
  '⇧ Shift': '⇧ Смена',
  'Writing trainer modes': 'Режимы тренажёра письма',
  'Hear the word': 'Прослушать слово',
  'Russian on-screen keyboard, ЙЦУКЕН layout': 'Экранная русская клавиатура, раскладка ЙЦУКЕН',
  'Backspace': 'Стереть',
  'Pronunciation studio': 'Студия произношения',
  'Playback 0.5×–1.0×': 'Скорость 0,5×–1,0×',
  '0.5× slowest': '0,5× медленно',
  '1.0× natural': '1,0× обычно',
  'Phonetic breakdown': 'Фонетический разбор',
  'How to shape it': 'Как произнести',
  'Offline phonetic self-check': 'Офлайн-самопроверка произношения',
  'Check your own pronunciation': 'Проверьте своё произношение',
  'Play the word at a slow speed, repeat it, then tick each point you heard in your own voice. This needs no microphone and no network.': 'Прослушайте слово медленно, повторите его и отметьте каждый пункт, который услышали в своём произношении. Микрофон и сеть не нужны.',
  'Stress landed on the marked syllable': 'Ударение на отмеченном слоге',
  'Hard and soft consonants matched the breakdown': 'Твёрдые и мягкие согласные соответствуют разбору',
  'Unstressed vowels were reduced, not fully pronounced': 'Безударные гласные ослаблены, а не произнесены полностью',
  'I said it clearly': 'Я произнёс это чётко',
  'Need more practice': 'Нужна ещё тренировка',
  'Tick all three points to save, or mark for more practice.': 'Отметьте все три пункта, чтобы сохранить, или отметьте, что нужна тренировка.',
  'Pronunciation practice · online bonus': 'Практика произношения · онлайн-бонус',
  'Speak and compare': 'Говорите и сравнивайте',
  'Speech recognition ready': 'Распознавание речи готово',
  'Start speaking': 'Начать говорить',
  'Say': 'Скажите',
  'Works offline': 'Работает офлайн',
  'Choose a word to practise': 'Выберите слово для тренировки',
  'Playback speed': 'Скорость воспроизведения',
  'Speech recognition': 'Распознавание речи',
  'Train your ear': 'Тренируйте слух',
  'Start with your ears. Play the audio first, answer from what you hear, then reveal the text and explanation.': 'Начните со слуха. Сначала включите аудио, ответьте по услышанному, затем откройте текст и пояснение.',
  'Works offline with device voices': 'Работает офлайн с голосами устройства',
  'Dictation': 'Диктант',
  'Dialogues': 'Диалоги',
  'Minimal pairs': 'Минимальные пары',
  'Audio-first dictation': 'Диктант на слух',
  'Listen and type what you hear': 'Слушайте и печатайте услышанное',
  'Play audio': 'Включить аудио',
  'Show hint': 'Показать подсказку',
  'Check dictation': 'Проверить диктант',
  'Next': 'Далее',
  'Type the dictation with the on-screen keys or your physical keyboard. The small hint shows the physical key that types each letter.': 'Печатайте диктант на экранных клавишах или на обычной клавиатуре. Маленькая подсказка показывает клавишу для каждой буквы.',
  'Listening trainer modes': 'Режимы тренажёра аудирования',
  'On-screen keyboard for dictation': 'Экранная клавиатура для диктанта',
  'Spot the language by eye and ear': 'Определяйте язык на глаз и на слух',
  'Train your ear and eye to separate Russian from languages that look or sound close: Ukrainian, Belarusian, Polish, Bulgarian, Serbian and more.': 'Тренируйте слух и внимание, чтобы отличать русский от похожих языков: украинского, белорусского, польского, болгарского, сербского и других.',
  'Spot the language': 'Определить язык',
  'Audio contrasts': 'Контрасты на слух',
  'Which language is this?': 'Что это за язык?',
  'Look at the highlighted letters first. Then choose the language.': 'Сначала посмотрите на выделенные буквы. Затем выберите язык.',
  'Previous': 'Назад',
  'Next challenge': 'Следующее задание',
  'Comparative dictionary': 'Сравнительный словарь',
  'Every entry gives the stressed Russian word, IPA, transliteration, part of speech, an audio trigger, translations in six languages, and a list of lookalikes, cognates, and false friends with their own IPA and audio.': 'Каждая статья содержит русское слово с ударением, транскрипцию IPA, транслитерацию, часть речи, озвучку, переводы на шесть языков и список похожих слов, когнатов и ложных друзей с их IPA и озвучкой.',
  'Level': 'Уровень',
  'Part of speech': 'Часть речи',
  'All parts of speech': 'Все части речи',
  'Noun': 'Существительное',
  'Verb': 'Глагол',
  'Adjective': 'Прилагательное',
  'Adverb': 'Наречие',
  'Numeral': 'Числительное',
  'Pronoun': 'Местоимение',
  'Preposition': 'Предлог',
  'Conjunction': 'Союз',
  'Particle': 'Частица',
  'Predicative': 'Слово состояния',
  'Interjection': 'Междометие',
  'Topic': 'Тема',
  'All topics': 'Все темы',
  'People & family': 'Люди и семья',
  'Food & drink': 'Еда и напитки',
  'Home & city': 'Дом и город',
  'Everyday life': 'Повседневная жизнь',
  'Nature & weather': 'Природа и погода',
  'Time': 'Время',
  'Work & study': 'Работа и учёба',
  'Society & ideas': 'Общество и идеи',
  'Language & culture': 'Язык и культура',
  'Health & body': 'Здоровье и тело',
  'Clothing & accessories': 'Одежда и аксессуары',
  'Travel & directions': 'Путешествия и направления',
  'Animals': 'Животные',
  'Technology & communication': 'Технологии и связь',
  'Emergency & safety': 'Чрезвычайные ситуации и безопасность',
  'Has lookalike in': 'Похожие слова в языках',
  'All lookalike languages': 'Все языки',
  'English': 'Английский',
  'Belarusian': 'Белорусский',
  'Slovak': 'Словацкий',
  'Bulgarian': 'Болгарский',
  'Serbian': 'Сербский',
  'Czech': 'Чешский',
  'Ukrainian': 'Украинский',
  'German': 'Немецкий',
  'French': 'Французский',
  'Spanish': 'Испанский',
  'Clear filters': 'Сбросить фильтры',
  'Compare sounds': 'Сравнить звучание',
  'gender:': 'род:',
  'Dictionary search and filters': 'Поиск и фильтры словаря',
  'Search the dictionary': 'Поиск по словарю',
  'Search a word, a meaning, a phrase, [slang]…': 'Найдите слово, значение или фразу…',
  'The Cyrillic alphabet': 'Кириллический алфавит',
  'Russian uses 33 letters: 10 vowels, 21 consonants, and 2 signs with no sound of their own. Many letters will look familiar, but a few are \'false friends\'. Learn each letter with a real word, then press the sound button to hear it.': 'В русском алфавите 33 буквы: 10 гласных, 21 согласная и 2 знака без собственного звука. Многие буквы знакомы, но некоторые — «ложные друзья». Учите каждую букву с настоящим словом и нажимайте кнопку звука, чтобы услышать его.',
  '33 letters: 10 vowels, 21 consonants, 2 silent signs': '33 буквы: 10 гласных, 21 согласная, 2 знака без звука',
  'Most letters keep one sound. Four letters change a consonant\'s sound when they follow it: е, ё, и, ю, я (plus ь).': 'Большинство букв обозначают один звук. Пять букв меняют звучание предыдущей согласной: е, ё, и, ю, я (и ь).',
  'Stress can change a vowel\'s sound: unstressed о sounds like а in Москва́.': 'Ударение меняет звучание гласных: безударное о звучит как а в слове Москва́.',
  'Ё always carries the stress. Russian often prints е for ё, so read carefully.': 'Буква ё всегда под ударением. В русском тексте её часто пишут как е, поэтому читайте внимательно.',
  'Surprise me': 'Удивите меня',
  'Hear the letter name': 'Прослушать название буквы',
  'Tap any letter to open it. Turn transliteration or stress marks on and off from the top bar.': 'Нажмите на букву, чтобы открыть её. Транслитерацию и знаки ударения можно включать в верхней панели.',
  'Reading rules worth knowing': 'Правила чтения, которые стоит знать',
  'Hard and soft consonants': 'Твёрдые и мягкие согласные',
  'Say each example word slowly. Stress marks show the stressed vowel: молоко́ is mo-lo-KO.': 'Произнесите каждое слово медленно. Знак ударения показывает ударную гласную: молоко́ звучит как mo-lo-KO.',
  'Letter': 'Буква',
  'Vowel': 'Гласная',
  'Consonant': 'Согласная',
  'Silent sign': 'Без звука',
  'Name': 'Название',
  'Sound': 'Звук',
  'Example word': 'Пример слова',
  'Grammar you can see': 'Грамматика в схемах',
  'Three big ideas carry most of Russian grammar: gender, case, and aspect. Explore each diagram, then look at the examples to see how the idea works in a real sentence. These guides are reference pages: you can return to them from any lesson.': 'Три главные идеи лежат в основе русской грамматики: род, падеж и вид. Изучите схемы, затем посмотрите примеры, чтобы увидеть, как это работает в предложении. Эти справочники доступны из любого урока.',
  'Apply it in a lesson': 'Применить в уроке',
  'Gender': 'Род',
  'Cases': 'Падежи',
  'Verb aspect': 'Вид глагола',
  'Grammar topics': 'Темы грамматики',
  'Find your starting point': 'Найдите свой уровень',
  'Twelve questions move from A1 to C2. Do your best without a dictionary. You can skip a question and choose your level manually at any time.': 'Двенадцать вопросов от A1 до C2. Постарайтесь ответить без словаря. Вопрос можно пропустить, а уровень выбрать вручную в любой момент.',
  'One check, zero pressure': 'Одна проверка, без давления',
  'The questions move from greetings to C2 idiom. Answer what you can; there is no penalty for guessing or skipping ahead. You will get a recommended level, a full answer review, and the freedom to choose a different level.': 'Вопросы идут от приветствий до идиом уровня C2. Отвечайте, как можете: за догадку или пропуск нет штрафа. Вы получите рекомендуемый уровень, разбор ответов и возможность выбрать другой уровень.',
  'Instant recommendation': 'Мгновенная рекомендация',
  'Every answer explained': 'Пояснение к каждому ответу',
  'Start placement check': 'Начать тест уровня',
  'Or choose your level manually': 'Или выберите уровень вручную',
  'Know where you want to start? Pick a level. It becomes your active level and unlocks on your path immediately. You can change it at any time.': 'Знаете, с чего начать? Выберите уровень. Он станет активным и сразу откроется в вашем пути. Его можно изменить в любой момент.',
  'Choose your level manually': 'Выберите уровень вручную',
  'Listen, repeat, and compare. Speech recognition is a bonus when your browser supports it online; the phonetic self-check works everywhere, offline.': 'Слушайте, повторяйте и сравнивайте. Распознавание речи — бонус в браузерах с поддержкой онлайн; фонетическая самопроверка работает везде, в том числе офлайн.',
  'Cyrillic · Russian': 'Кириллица · русский',
  'All letters': 'Все буквы',
  'Similar sounding words in other languages': 'Похожие по звучанию слова в других языках',
  'Which word do you hear?': 'Какое слово вы слышите?',
  'Hide hint': 'Скрыть подсказку',
  'Correct': 'Верно',
  'Not quite': 'Не совсем',
  'Not quite yet': 'Пока не совсем верно',
  'Answer:': 'Ответ:',
  'Spelling drill': 'Тренировка правописания',
  'Sentence construction': 'Сборка предложения',
  'Tap the words below in the correct order. Tap a word in your sentence to send it back.': 'Нажимайте на слова ниже в правильном порядке. Нажмите на слово в предложении, чтобы вернуть его назад.',
  'Start over': 'Начать заново',
  'Next sentence': 'Следующее предложение',
  'Remove word': 'Убрать слово',
  'Available words': 'Доступные слова',
  'Spoken dialogue': 'Диалог',
  'Hide text': 'Скрыть текст',
  'Reveal text': 'Показать текст',
  'Play whole dialogue': 'Включить весь диалог',
  'Stop': 'Остановить',
  'Comprehension': 'Понимание',
  'What did you hear?': 'Что вы услышали?',
  'Tap ▶ to hear this line. Reveal the text after you have listened.': 'Нажмите ▶, чтобы услышать реплику. Откройте текст после прослушивания.',
  'Minimal-pair drill': 'Тренировка минимальных пар',
  'Play the word': 'Включить слово',
  'Play again': 'Включить снова',
  'Next pair': 'Следующая пара',
  'Focus:': 'Фокус:',
  '. Play the hidden word, then choose the spelling you heard. The IPA and notes appear after you answer.': '. Включите скрытое слово и выберите услышанное написание. IPA и пояснения появятся после ответа.',
  'Audio discrimination': 'Различение на слух',
  'Play all': 'Включить всё',
  'Listening tip': 'Совет по аудированию',
  'Blind listening challenge': 'Задание на слух без текста',
  'Blind challenge': 'Задание вслепую',
  'Play a hidden word. Can you name the language?': 'Включите скрытое слово. Сможете определить язык?',
  'Play a hidden word': 'Включить скрытое слово',
  'Listen, then choose the language you heard.': 'Послушайте и выберите язык, который услышали.',
  'No word has been played yet. Hide the spelling and test your ear.': 'Слово ещё не включено. Скройте написание и проверьте слух.',
  'Listen again and compare the highlighted letters with the answer.': 'Прослушайте ещё раз и сравните выделенные буквы с ответом.',
  'Start again': 'Начать заново',
  'Exit check': 'Выйти из теста',
  'Choose the best answer': 'Выберите лучший ответ',
  'Exit': 'Выйти',
  'Next question': 'Следующий вопрос',
  'See my result': 'Показать результат',
  'Retake placement check': 'Пройти тест уровня снова',
  'Retake check': 'Пройти тест снова',
  'Placement complete': 'Тест завершён',
  'Your recommended level is': 'Рекомендуемый уровень:',
  'Last result:': 'Последний результат:',
  'Prefer a different level?': 'Хотите другой уровень?',
  'Pick any level to make it your active level. Every level and lesson stays open to explore regardless.': 'Выберите любой уровень, чтобы сделать его активным. Все уровни и уроки всё равно остаются открытыми.',
  'Review every answer': 'Разбор всех ответов',
  'Read the explanation for each question. This is where the real placement learning happens.': 'Прочитайте пояснение к каждому вопросу. Здесь и происходит настоящее обучение.',
  'Your answer:': 'Ваш ответ:',
  'Correct answer:': 'Правильный ответ:',
  'No answer': 'Нет ответа',
  'Your level is set to {level} and unlocked on your path.': 'Ваш уровень — {level}, он открыт в вашем пути.',
  'The recommendation is a starting point, not a verdict. To study at another level, choose it below.': 'Рекомендация — это отправная точка, а не приговор. Чтобы заниматься на другом уровне, выберите его ниже.',
  'You answered {score} of {total} questions correctly ({percent}%). {description}': 'Верно {score} из {total} вопросов ({percent}%). {description}',
  'This trainer practises {language}, your base language in this direction. For your target language, use Lessons, Practice, Flashcards and Simple Mode.': 'Этот тренажёр работает с языком «{language}» — вашим основным в этом направлении. Для изучаемого языка используйте уроки, практику, карточки и простой режим.'
};

// Pattern-based UI strings for Russian base (counters and phrases with a dynamic word).
const RU_PATTERNS = [
  [/^(.*) · East Slavic$/, '$1 · восточнославянские'],
  [/^(.*) · West Slavic$/, '$1 · западнославянские'],
  [/^(.*) · South Slavic$/, '$1 · южнославянские'],
  [/^(.*) · Germanic$/, '$1 · германские'],
  [/^(.*) · Romance$/, '$1 · романские'],
  [/^(\d+) of (\d+) entries$/, '$1 из $2 записей'],
  [/^(\d+) min$/, '$1 мин'],
  [/^(\d+)\/(\d+) questions$/, '$1/$2 вопросов'],
  [/^(\d+) challenges$/, 'Заданий: $1'],
  [/^(\d+) letters · start typing…$/, 'Букв: $1 · начните вводить…'],
  [/^(\d+) letters · type what you hear…$/, 'Букв: $1 · введите услышанное…'],
  [/^(\d+) questions · about (\d+) minutes$/, '$1 вопросов · около $2 минут'],
  [/^Play at ([\d.]+)×$/, 'Слушать на $1×'],
  [/^Play ([\d.]+)×$/, 'Слушать $1×'],
  [/^Hear (.+)$/, 'Прослушать: $1'],
  [/^Hear: (.+)$/, 'Прослушать: $1'],
  [/^Questions on “(.+)”$/, 'Вопросы к тексту «$1»'],
  [/^(\d+) of (\d+) exercises solved$/, 'Решено $1 из $2 упражнений'],
  [/^(\d+) letters · type with the keyboard below…$/, 'Букв: $1 · печатайте на клавиатуре ниже…'],
  [/^Write the word for “(.+)”$/, 'Напишите слово «$1»'],
  [/^Spoken dialogue · (.+)$/, 'Диалог · $1'],
  [/^Audio discrimination · (.+)$/, 'Различение на слух · $1'],
  [/^Play line (\d+)$/, 'Включить реплику $1'],
  [/^Hear the snippet in (.+)$/, 'Прослушать отрывок: $1'],
  [/^Hear (.+) in (.+)$/, 'Прослушать «$1» ($2)'],
  [/^It is (.+), not (.+)$/, 'Это $1, а не $2'],
  [/^Correct · (.+)$/, 'Верно · $1'],
  [/^Correct · \+(\d+) XP$/, 'Верно · +$1 XP'],
  [/^The word was (.+)$/, 'Это было слово $1'],
  [/^Question (\d+) of (\d+)$/, 'Вопрос $1 из $2'],
  [/^(\d+)\/(\d+) correct · recommended (.+)$/, '$1/$2 верно · рекомендуется $3'],
  [/^(\d+) out of (\d+) correct$/, '$1 из $2 верно'],
  [/^You answered (\d+) of (\d+) questions correctly \((\d+)%\).?\s*(.*)$/, 'Верно $1 из $2 вопросов ($3%). $4'],
  [/^The recommendation is a starting point, not a verdict\. To study at another level, choose it below\. Your level is set to (.+) and unlocked on your path\.$/, 'Рекомендация — это отправная точка, а не приговор. Чтобы заниматься на другом уровне, выберите его ниже. Ваш уровень — $1, он открыт в вашем пути.'],
  [/^Start (.+)$/, 'Начать $1']
];

/** Return a deep copy of course data with explanatory content translated to the base language. */
export function localizeData(data, locale = 'en') {
  const map = data?.i18n?.[locale];
  if (!map) return data;
  // Language examples, answer keys and translated words must stay in their course language.
  const skipped = new Set(['meta', 'i18n', 'target', 'source', 'example', 'exampleSource', 'exampleTranslit', 'translit', 'nativeTitle', 'options', 'answers', 'answer', 'ru', 'en', 'word', 'sentence']);
  const walk = (value) => {
    if (typeof value === 'string') return map[value] ?? value;
    if (Array.isArray(value)) return value.map(walk);
    if (value && typeof value === 'object') {
      const out = {};
      for (const [key, child] of Object.entries(value)) {
        if (skipped.has(key)) { out[key] = child; continue; }
        if (key === 'title' && Object.prototype.hasOwnProperty.call(value, 'nativeTitle')) { out[key] = child; continue; }
        out[key] = walk(child);
      }
      return out;
    }
    return value;
  };
  return walk(data);
}

/** Translate the text nodes and key attributes of a rendered view with the interface dictionary. */
export function translateDom(root, t) {
  if (!root || typeof t !== 'function') return;
  const skipped = 'script, style, textarea, code, pre, kbd, [data-no-i18n], .contrast-words';
  const localizeValue = (value) => {
    const match = String(value).match(/^(\s*)([\s\S]*?)(\s*)$/);
    const trimmed = match[2];
    if (!trimmed || !/[A-Za-z]/.test(trimmed)) return value;
    let translated = t(trimmed);
    if (translated === trimmed) {
      const patterns = t.locale === 'ru' ? RU_PATTERNS : t.locale === 'pl' ? PL_PATTERNS : null;
      if (patterns) {
        for (const [pattern, replacer] of patterns) {
          if (pattern.test(trimmed)) { translated = trimmed.replace(pattern, replacer); break; }
        }
      }
    }
    return translated === trimmed ? value : `${match[1]}${translated}${match[3]}`;
  };
  const doc = root.ownerDocument || document;
  if (root.nodeType === 3) {
    if (root.parentElement && !root.parentElement.closest(skipped)) root.nodeValue = localizeValue(root.nodeValue);
    return;
  }
  if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
  const walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
      if (node.parentElement && node.parentElement.closest(skipped)) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    }
  });
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach((node) => {
    const next = localizeValue(node.nodeValue);
    if (next !== node.nodeValue) node.nodeValue = next;
  });
  const elements = root.querySelectorAll ? root.querySelectorAll('[aria-label], [title], [placeholder], [alt]') : [];
  elements.forEach((el) => {
    if (el.closest('[data-no-i18n]')) return;
    ['aria-label', 'title', 'placeholder', 'alt'].forEach((name) => {
      if (!el.hasAttribute(name)) return;
      const current = el.getAttribute(name);
      const next = localizeValue(current);
      if (next !== current) el.setAttribute(name, next);
    });
  });
}

/** Create a translator for the interface locale. Unknown or missing strings stay in English. */
export function createTranslator(locale = 'en') {
  const dict = locale === 'ru' ? RU : locale === 'pl' ? PL : null;
  const t = (text, vars) => {
    let out = (dict && dict[text]) || text;
    if (vars) {
      out = out.replace(/\{(\w+)\}/g, (match, key) => (vars[key] !== undefined ? String(vars[key]) : match));
    }
    return out;
  };
  t.locale = locale;
  return t;
}

/** Plural helper for Russian counts, e.g. plural(count, ['день', 'дня', 'дней']). */
export function pluralRu(count, forms) {
  const n = Math.abs(Number(count) || 0);
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return forms[0];
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return forms[1];
  return forms[2];
}
