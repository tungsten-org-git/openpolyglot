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
    locale: base.code === 'ru' ? 'ru' : 'en',
    forwardValue: `${String(source.code).toLowerCase()}-${String(target.code).toLowerCase()}`,
    reverseValue: `${String(target.code).toLowerCase()}-${String(source.code).toLowerCase()}`
  };
}

const RU_LANGUAGES = {
  en: { label: 'Английский', name: 'английский', genitive: 'английского языка', nativeName: 'English' },
  ru: { label: 'Русский', name: 'русский', genitive: 'русского языка', nativeName: 'Русский язык' },
  pl: { label: 'Польский', name: 'польский', genitive: 'польского языка', nativeName: 'Polski' }
};

/** Localized name of a language object from meta. form: label | name | genitive | nativeName. */
export function languageName(lang, locale = 'en', form = 'label') {
  if (!lang) return '';
  if (locale === 'ru' && RU_LANGUAGES[lang.code]?.[form]) return RU_LANGUAGES[lang.code][form];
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
  'Mastery': 'Мастерство',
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
  'Rate how easy it was to recall the answer. <strong>Again</strong> brings the card back in 10 minutes.': 'Оцените, как легко удалось вспомнить ответ. {again} вернёт карточку через 10 минут.',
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
  'Your data stays yours': 'Ваши данные остаются у вас',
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
  'All progress was reset.': 'Весь прогресс сброшен.'
};

/** Create a translator for the interface locale. Unknown or missing strings stay in English. */
export function createTranslator(locale = 'en') {
  const dict = locale === 'ru' ? RU : null;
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
