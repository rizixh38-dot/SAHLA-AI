import type { ToolId, UiLanguage } from './types';

export interface TranslationStrings {
  brandName: string;
  tagline: string;
  navHome: string;
  navChat: string;
  navTranslator: string;
  navWriter: string;
  navTools: string;
  navSettings: string;
  newChat: string;
  recentConversations: string;
  noConversationsYet: string;
  startFirstConversation: string;
  popularTools: string;
  viewAllTools: string;
  askAnythingPlaceholder: string;
  send: string;
  stop: string;
  copy: string;
  copied: string;
  share: string;
  shared: string;
  regenerate: string;
  delete: string;
  deleteConfirmTitle: string;
  deleteConfirmBody: string;
  cancel: string;
  confirmDelete: string;
  clearAllHistory: string;
  welcomeTitle: string;
  welcomeSubtitle: string;
  guestSyncHint: string;
  signInGoogle: string;
  signOut: string;
  signedInAs: string;
  guestMode: string;
  planFree: string;
  dailyUsage: string;
  requestsToday: string;
  resetsDaily: string;
  limitReachedTitle: string;
  limitReachedBody: string;
  responseLanguage: string;
  uiLanguage: string;
  autoDetectLabel: string;
  autoDetectDesc: string;
  appearance: string;
  darkMode: string;
  lightMode: string;
  settingsTitle: string;
  settingsSubtitle: string;
  translatorTitle: string;
  translatorSubtitle: string;
  sourceLanguage: string;
  targetLanguage: string;
  sourcePlaceholder: string;
  translateAction: string;
  translating: string;
  detectedSource: string;
  swapLanguages: string;
  openInChat: string;
  translationPlaceholder: string;
  writerTitle: string;
  writerSubtitle: string;
  writerPromptLabel: string;
  writerPromptPlaceholder: string;
  generate: string;
  generating: string;
  formatLabel: string;
  toneLabel: string;
  lengthLabel: string;
  outputLabel: string;
  resultPlaceholder: string;
  tryAgain: string;
  chatEmptyTitle: string;
  chatEmptySubtitle: string;
  openConversation: string;
  menuOpen: string;
  menuClose: string;
  tools: Record<ToolId, { name: string; shortDesc: string; promptPlaceholder: string; ctaLabel: string }>;
}

export const TRANSLATIONS: Record<UiLanguage, TranslationStrings> = {
  en: {
    brandName: 'SAHLA AI',
    tagline: 'Your World. Your Language. Your AI.',
    navHome: 'Home',
    navChat: 'Chat',
    navTranslator: 'Translator',
    navWriter: 'Writer',
    navTools: 'Tools',
    navSettings: 'Settings',
    newChat: 'New Chat',
    recentConversations: 'Recent Conversations',
    noConversationsYet: 'No conversations yet',
    startFirstConversation: 'Start a chat or try one of the tools to see your history here.',
    popularTools: 'Popular Tools',
    viewAllTools: 'All 8 tools',
    askAnythingPlaceholder: 'Ask SAHLA anything in Arabic, English, French, Spanish...',
    send: 'Send',
    stop: 'Stop',
    copy: 'Copy',
    copied: 'Copied',
    share: 'Share',
    shared: 'Shared',
    regenerate: 'Regenerate',
    delete: 'Delete',
    deleteConfirmTitle: 'Delete conversation?',
    deleteConfirmBody: 'This will permanently remove this conversation and its messages.',
    cancel: 'Cancel',
    confirmDelete: 'Delete',
    clearAllHistory: 'Delete all conversations',
    welcomeTitle: 'Think clearly in every language.',
    welcomeSubtitle: 'Chat, translate, write, learn, and clarify complex ideas seamlessly across Arabic, English, French, Spanish, and more.',
    guestSyncHint: 'Sign in with Google to save your chat history across devices.',
    signInGoogle: 'Sign in with Google',
    signOut: 'Sign out',
    signedInAs: 'Signed in as',
    guestMode: 'Local guest session',
    planFree: 'Free plan',
    dailyUsage: 'Daily usage',
    requestsToday: 'requests used today',
    resetsDaily: 'Resets at midnight UTC',
    limitReachedTitle: 'Daily AI limit reached',
    limitReachedBody: 'You have used all {limit} requests available on the Free plan today. AI features will unlock again at midnight UTC.',
    responseLanguage: 'Preferred response language',
    uiLanguage: 'Interface language',
    autoDetectLabel: 'Auto-detect language',
    autoDetectDesc: 'Automatically match the language you write in.',
    appearance: 'Appearance',
    darkMode: 'Dark mode',
    lightMode: 'Light mode',
    settingsTitle: 'Settings',
    settingsSubtitle: 'Manage language, appearance, daily quota, and saved conversations.',
    translatorTitle: 'AI Translator',
    translatorSubtitle: 'Translate with nuance and automatically identify the source language.',
    sourceLanguage: 'Source',
    targetLanguage: 'Target',
    sourcePlaceholder: 'Paste or type text in any language...',
    translateAction: 'Translate',
    translating: 'Translating...',
    detectedSource: 'Detected',
    swapLanguages: 'Swap languages',
    openInChat: 'Continue in Chat',
    translationPlaceholder: 'Your translation and detected source language will appear here.',
    writerTitle: 'AI Writer',
    writerSubtitle: 'Draft polished emails, messages, ads, descriptions, and creative copy.',
    writerPromptLabel: 'Your prompt or text',
    writerPromptPlaceholder: 'Example: Write a concise launch announcement email for a bilingual productivity app...',
    generate: 'Generate',
    generating: 'Generating...',
    formatLabel: 'Format',
    toneLabel: 'Tone',
    lengthLabel: 'Length',
    outputLabel: 'Result',
    resultPlaceholder: 'Your AI response will appear here.',
    tryAgain: 'Retry',
    chatEmptyTitle: 'Start a multilingual conversation',
    chatEmptySubtitle: 'Write in Arabic, English, French, Spanish, or any language you prefer.',
    openConversation: 'Open',
    menuOpen: 'Open menu',
    menuClose: 'Close menu',
    tools: {
      chat: {
        name: 'AI Chat',
        shortDesc: 'Ask questions, brainstorm, and converse in any language.',
        promptPlaceholder: 'Ask a question...',
        ctaLabel: 'Open Chat',
      },
      translator: {
        name: 'AI Translator',
        shortDesc: 'Nuanced translation with automatic source language detection.',
        promptPlaceholder: 'Enter text to translate...',
        ctaLabel: 'Translate',
      },
      writer: {
        name: 'AI Writer',
        shortDesc: 'Emails, messages, ads, product descriptions, and creative pieces.',
        promptPlaceholder: 'Describe what you want to write...',
        ctaLabel: 'Write',
      },
      learning: {
        name: 'AI Learning',
        shortDesc: 'Explain school subjects, answer questions, and practice languages.',
        promptPlaceholder: 'What subject or language would you like to practice?',
        ctaLabel: 'Start Lesson',
      },
      ideas: {
        name: 'AI Ideas',
        shortDesc: 'Generate business concepts, creative directions, and project plans.',
        promptPlaceholder: 'Describe your goal, market, or project topic...',
        ctaLabel: 'Generate Ideas',
      },
      summarizer: {
        name: 'AI Summarizer',
        shortDesc: 'Condense long articles, notes, or transcripts into clear takeaways.',
        promptPlaceholder: 'Paste the text you want summarized...',
        ctaLabel: 'Summarize',
      },
      rewriter: {
        name: 'AI Rewriter',
        shortDesc: 'Refine tone, clarity, and voice without losing your core meaning.',
        promptPlaceholder: 'Paste text you want to rewrite...',
        ctaLabel: 'Rewrite',
      },
      explainer: {
        name: 'AI Explainer',
        shortDesc: 'Break down complex topics into plain language and simple analogies.',
        promptPlaceholder: 'Enter a difficult concept to simplify...',
        ctaLabel: 'Explain',
      },
    },
  },
  ar: {
    brandName: 'SAHLA AI',
    tagline: 'عالمك. لغتك. ذكاؤك الاصطناعي.',
    navHome: 'الرئيسية',
    navChat: 'المحادثة',
    navTranslator: 'المترجم',
    navWriter: 'الكاتب',
    navTools: 'الأدوات',
    navSettings: 'الإعدادات',
    newChat: 'محادثة جديدة',
    recentConversations: 'المحادثات الأخيرة',
    noConversationsYet: 'لا توجد محادثات بعد',
    startFirstConversation: 'ابدأ محادثة أو جرّب إحدى الأدوات لتظهر محادثاتك هنا.',
    popularTools: 'الأدوات الشائعة',
    viewAllTools: 'جميع الأدوات (8)',
    askAnythingPlaceholder: 'اسأل سهلا أي شيء بالعربية أو الإنجليزية أو الفرنسية أو الإسبانية...',
    send: 'إرسال',
    stop: 'إيقاف',
    copy: 'نسخ',
    copied: 'تم النسخ',
    share: 'مشاركة',
    shared: 'تمت المشاركة',
    regenerate: 'إعادة التوليد',
    delete: 'حذف',
    deleteConfirmTitle: 'حذف المحادثة؟',
    deleteConfirmBody: 'سيتم حذف هذه المحادثة وجميع رسائلها نهائياً.',
    cancel: 'إلغاء',
    confirmDelete: 'حذف',
    clearAllHistory: 'حذف جميع المحادثات',
    welcomeTitle: 'فكّر بوضوح بأي لغة.',
    welcomeSubtitle: 'تحدث وترجم واكتب وتعلّم وبسّط الأفكار المعقدة بسلاسة عبر العربية والإنجليزية والفرنسية والإسبانية وغيرها.',
    guestSyncHint: 'سجّل الدخول بحساب Google لحفظ سجل محادثاتك عبر أجهزتك.',
    signInGoogle: 'تسجيل الدخول بـ Google',
    signOut: 'تسجيل الخروج',
    signedInAs: 'تم تسجيل الدخول باسم',
    guestMode: 'جلسة ضيف محلية',
    planFree: 'الخطة المجانية',
    dailyUsage: 'الاستخدام اليومي',
    requestsToday: 'طلب مستخدم اليوم',
    resetsDaily: 'يُعاد الضبط عند منتصف الليل UTC',
    limitReachedTitle: 'تم الوصول إلى الحد اليومي للذكاء الاصطناعي',
    limitReachedBody: 'لقد استخدمت جميع الطلبات المتاحة ({limit}) ضمن الخطة المجانية اليوم. ستُتاح ميزات الذكاء الاصطناعي مجدداً عند منتصف الليل UTC.',
    responseLanguage: 'لغة الرد المفضلة',
    uiLanguage: 'لغة الواجهة',
    autoDetectLabel: 'التعرف التلقائي على اللغة',
    autoDetectDesc: 'مطابقة لغة الرد تلقائياً مع اللغة التي تكتب بها.',
    appearance: 'المظهر',
    darkMode: 'الوضع الداكن',
    lightMode: 'الوضع الفاتح',
    settingsTitle: 'الإعدادات',
    settingsSubtitle: 'إدارة اللغة والمظهر والحد اليومي والمحادثات المحفوظة.',
    translatorTitle: 'مترجم الذكاء الاصطناعي',
    translatorSubtitle: 'ترجمة دقيقة مع اكتشاف لغة المصدر تلقائياً.',
    sourceLanguage: 'المصدر',
    targetLanguage: 'الهدف',
    sourcePlaceholder: 'الصق أو اكتب النص بأي لغة...',
    translateAction: 'ترجمة',
    translating: 'جارٍ الترجمة...',
    detectedSource: 'تم الكشف',
    swapLanguages: 'تبديل اللغتين',
    openInChat: 'متابعة في المحادثة',
    translationPlaceholder: 'ستظهر الترجمة ولغة المصدر المكتشفة هنا.',
    writerTitle: 'كاتب الذكاء الاصطناعي',
    writerSubtitle: 'صياغة رسائل البريد والإعلانات والأوصاف والمحتوى الإبداعي.',
    writerPromptLabel: 'النص أو الطلب',
    writerPromptPlaceholder: 'مثال: اكتب رسالة بريد إلكتروني لإطلاق تطبيق إنتاجية ثنائي اللغة...',
    generate: 'توليد',
    generating: 'جارٍ التوليد...',
    formatLabel: 'الصيغة',
    toneLabel: 'الأسلوب',
    lengthLabel: 'الطول',
    outputLabel: 'النتيجة',
    resultPlaceholder: 'ستظهر استجابة الذكاء الاصطناعي هنا.',
    tryAgain: 'إعادة المحاولة',
    chatEmptyTitle: 'ابدأ محادثة متعددة اللغات',
    chatEmptySubtitle: 'اكتب بالعربية أو الإنجليزية أو الفرنسية أو الإسبانية أو أي لغة تفضلها.',
    openConversation: 'فتح',
    menuOpen: 'فتح القائمة',
    menuClose: 'إغلاق القائمة',
    tools: {
      chat: {
        name: 'محادثة ذكية',
        shortDesc: 'اطرح الأسئلة وناقش الأفكار وتحدث بأي لغة.',
        promptPlaceholder: 'اكتب سؤالك...',
        ctaLabel: 'افتح المحادثة',
      },
      translator: {
        name: 'المترجم الذكي',
        shortDesc: 'ترجمة طبيعية مع اكتشاف تلقائي للغة المصدر.',
        promptPlaceholder: 'أدخل النص للترجمة...',
        ctaLabel: 'ترجم',
      },
      writer: {
        name: 'الكاتب الذكي',
        shortDesc: 'رسائل بريد وإعلانات وأوصاف ومحتوى إبداعي.',
        promptPlaceholder: 'صف المحتوى الذي تريد كتابته...',
        ctaLabel: 'اكتب',
      },
      learning: {
        name: 'التعلّم الذكي',
        shortDesc: 'شرح المواد الدراسية والإجابة عن الأسئلة وممارسة اللغات.',
        promptPlaceholder: 'ما الموضوع أو اللغة التي تريد ممارستها؟',
        ctaLabel: 'ابدأ الدرس',
      },
      ideas: {
        name: 'أفكار ذكية',
        shortDesc: 'توليد أفكار مشاريع ومفاهيم إبداعية وخطط عمل.',
        promptPlaceholder: 'صف هدفك أو مجالك أو فكرة مشروعك...',
        ctaLabel: 'ولّد الأفكار',
      },
      summarizer: {
        name: 'الملخّص الذكي',
        shortDesc: 'تلخيص المقالات والنصوص الطويلة إلى نقاط واضحة.',
        promptPlaceholder: 'الصق النص الذي تريد تلخيصه...',
        ctaLabel: 'لخّص',
      },
      rewriter: {
        name: 'إعادة الصياغة',
        shortDesc: 'تحسين الأسلوب والوضوح مع الحفاظ على المعنى.',
        promptPlaceholder: 'الصق النص لإعادة صياغته...',
        ctaLabel: 'أعد الصياغة',
      },
      explainer: {
        name: 'المبسّط الذكي',
        shortDesc: 'شرح المفاهيم الصعبة بلغة بسيطة وأمثلة قريبة.',
        promptPlaceholder: 'أدخل مفهوماً صعباً لتبسيطه...',
        ctaLabel: 'اشرح',
      },
    },
  },
  fr: {
    brandName: 'SAHLA AI',
    tagline: 'Votre monde. Votre langue. Votre IA.',
    navHome: 'Accueil',
    navChat: 'Chat',
    navTranslator: 'Traducteur',
    navWriter: 'Rédacteur',
    navTools: 'Outils',
    navSettings: 'Paramètres',
    newChat: 'Nouvelle conversation',
    recentConversations: 'Conversations récentes',
    noConversationsYet: 'Aucune conversation',
    startFirstConversation: 'Démarrez une conversation ou essayez un outil pour voir votre historique.',
    popularTools: 'Outils populaires',
    viewAllTools: 'Tous les outils (8)',
    askAnythingPlaceholder: 'Posez une question en arabe, anglais, français ou espagnol...',
    send: 'Envoyer',
    stop: 'Arrêter',
    copy: 'Copier',
    copied: 'Copié',
    share: 'Partager',
    shared: 'Partagé',
    regenerate: 'Régénérer',
    delete: 'Supprimer',
    deleteConfirmTitle: 'Supprimer la conversation ?',
    deleteConfirmBody: 'Cette action supprimera définitivement cette conversation et ses messages.',
    cancel: 'Annuler',
    confirmDelete: 'Supprimer',
    clearAllHistory: 'Supprimer tout l’historique',
    welcomeTitle: 'Pensez clairement dans chaque langue.',
    welcomeSubtitle: 'Discutez, traduisez, rédigez, apprenez et clarifiez des idées complexes en arabe, anglais, français, espagnol et plus.',
    guestSyncHint: 'Connectez-vous avec Google pour sauvegarder votre historique sur vos appareils.',
    signInGoogle: 'Se connecter avec Google',
    signOut: 'Se déconnecter',
    signedInAs: 'Connecté en tant que',
    guestMode: 'Session locale invité',
    planFree: 'Offre gratuite',
    dailyUsage: 'Utilisation quotidienne',
    requestsToday: 'requêtes utilisées aujourd’hui',
    resetsDaily: 'Réinitialisation à minuit UTC',
    limitReachedTitle: 'Limite quotidienne atteinte',
    limitReachedBody: 'Vous avez utilisé les {limit} requêtes disponibles aujourd’hui sur l’offre gratuite. Les outils IA se réinitialiseront à minuit UTC.',
    responseLanguage: 'Langue de réponse préférée',
    uiLanguage: 'Langue de l’interface',
    autoDetectLabel: 'Détection automatique',
    autoDetectDesc: 'Répondre automatiquement dans la langue que vous utilisez.',
    appearance: 'Apparence',
    darkMode: 'Mode sombre',
    lightMode: 'Mode clair',
    settingsTitle: 'Paramètres',
    settingsSubtitle: 'Gérez la langue, l’apparence, le quota quotidien et vos conversations.',
    translatorTitle: 'Traducteur IA',
    translatorSubtitle: 'Traduisez avec nuance et identifiez automatiquement la langue source.',
    sourceLanguage: 'Source',
    targetLanguage: 'Cible',
    sourcePlaceholder: 'Collez ou saisissez un texte dans n’importe quelle langue...',
    translateAction: 'Traduire',
    translating: 'Traduction...',
    detectedSource: 'Détectée',
    swapLanguages: 'Inverser les langues',
    openInChat: 'Continuer dans le Chat',
    translationPlaceholder: 'Votre traduction et la langue détectée apparaîtront ici.',
    writerTitle: 'Rédacteur IA',
    writerSubtitle: 'Rédigez des e-mails, messages, publicités, descriptions et textes créatifs.',
    writerPromptLabel: 'Votre texte ou consigne',
    writerPromptPlaceholder: 'Exemple : Rédige un e-mail de lancement pour une application multilingue...',
    generate: 'Générer',
    generating: 'Génération...',
    formatLabel: 'Format',
    toneLabel: 'Ton',
    lengthLabel: 'Longueur',
    outputLabel: 'Résultat',
    resultPlaceholder: 'Votre réponse IA apparaîtra ici.',
    tryAgain: 'Réessayer',
    chatEmptyTitle: 'Lancez une conversation multilingue',
    chatEmptySubtitle: 'Écrivez en arabe, anglais, français, espagnol ou toute autre langue.',
    openConversation: 'Ouvrir',
    menuOpen: 'Ouvrir le menu',
    menuClose: 'Fermer le menu',
    tools: {
      chat: { name: 'Chat IA', shortDesc: 'Posez des questions et échangez dans toutes les langues.', promptPlaceholder: 'Posez une question...', ctaLabel: 'Ouvrir le Chat' },
      translator: { name: 'Traducteur IA', shortDesc: 'Traduction fidèle avec détection automatique.', promptPlaceholder: 'Texte à traduire...', ctaLabel: 'Traduire' },
      writer: { name: 'Rédacteur IA', shortDesc: 'E-mails, messages, annonces, descriptions et créations.', promptPlaceholder: 'Décrivez votre texte...', ctaLabel: 'Rédiger' },
      learning: { name: 'Apprentissage IA', shortDesc: 'Expliquez des cours et pratiquez des langues.', promptPlaceholder: 'Quel sujet voulez-vous étudier ?', ctaLabel: 'Commencer' },
      ideas: { name: 'Idées IA', shortDesc: 'Générez des idées business et plans de projet.', promptPlaceholder: 'Décrivez votre objectif...', ctaLabel: 'Générer' },
      summarizer: { name: 'Résumé IA', shortDesc: 'Condensez de longs textes en points clés.', promptPlaceholder: 'Collez le texte à résumer...', ctaLabel: 'Résumer' },
      rewriter: { name: 'Réécriture IA', shortDesc: 'Ajustez le ton et la clarté de vos textes.', promptPlaceholder: 'Collez le texte à réécrire...', ctaLabel: 'Réécrire' },
      explainer: { name: 'Explication IA', shortDesc: 'Simplifiez les concepts difficiles avec des exemples.', promptPlaceholder: 'Entrez un concept à expliquer...', ctaLabel: 'Expliquer' },
    },
  },
  es: {
    brandName: 'SAHLA AI',
    tagline: 'Tu mundo. Tu idioma. Tu IA.',
    navHome: 'Inicio',
    navChat: 'Chat',
    navTranslator: 'Traductor',
    navWriter: 'Redactor',
    navTools: 'Herramientas',
    navSettings: 'Ajustes',
    newChat: 'Nuevo chat',
    recentConversations: 'Conversaciones recientes',
    noConversationsYet: 'Aún no hay conversaciones',
    startFirstConversation: 'Inicia un chat o prueba una herramienta para ver tu historial aquí.',
    popularTools: 'Herramientas populares',
    viewAllTools: 'Las 8 herramientas',
    askAnythingPlaceholder: 'Pregunta a SAHLA en árabe, inglés, francés o español...',
    send: 'Enviar',
    stop: 'Detener',
    copy: 'Copiar',
    copied: 'Copiado',
    share: 'Compartir',
    shared: 'Compartido',
    regenerate: 'Regenerar',
    delete: 'Eliminar',
    deleteConfirmTitle: '¿Eliminar conversación?',
    deleteConfirmBody: 'Esto eliminará permanentemente la conversación y sus mensajes.',
    cancel: 'Cancelar',
    confirmDelete: 'Eliminar',
    clearAllHistory: 'Eliminar todo el historial',
    welcomeTitle: 'Piensa con claridad en cualquier idioma.',
    welcomeSubtitle: 'Chatea, traduce, escribe, aprende y simplifica ideas complejas en árabe, inglés, francés, español y más.',
    guestSyncHint: 'Inicia sesión con Google para guardar tu historial entre dispositivos.',
    signInGoogle: 'Iniciar sesión con Google',
    signOut: 'Cerrar sesión',
    signedInAs: 'Sesión iniciada como',
    guestMode: 'Sesión local de invitado',
    planFree: 'Plan gratuito',
    dailyUsage: 'Uso diario',
    requestsToday: 'solicitudes usadas hoy',
    resetsDaily: 'Se reinicia a medianoche UTC',
    limitReachedTitle: 'Límite diario alcanzado',
    limitReachedBody: 'Has usado las {limit} solicitudes disponibles hoy en el plan gratuito. Las funciones de IA volverán a estar disponibles a medianoche UTC.',
    responseLanguage: 'Idioma de respuesta preferido',
    uiLanguage: 'Idioma de la interfaz',
    autoDetectLabel: 'Detección automática',
    autoDetectDesc: 'Responder automáticamente en el idioma en que escribes.',
    appearance: 'Apariencia',
    darkMode: 'Modo oscuro',
    lightMode: 'Modo claro',
    settingsTitle: 'Ajustes',
    settingsSubtitle: 'Gestiona idioma, apariencia, límite diario y conversaciones guardadas.',
    translatorTitle: 'Traductor IA',
    translatorSubtitle: 'Traduce con precisión y detecta el idioma original automáticamente.',
    sourceLanguage: 'Origen',
    targetLanguage: 'Destino',
    sourcePlaceholder: 'Pega o escribe texto en cualquier idioma...',
    translateAction: 'Traducir',
    translating: 'Traduciendo...',
    detectedSource: 'Detectado',
    swapLanguages: 'Intercambiar idiomas',
    openInChat: 'Continuar en Chat',
    translationPlaceholder: 'Tu traducción y el idioma detectado aparecerán aquí.',
    writerTitle: 'Redactor IA',
    writerSubtitle: 'Crea correos, mensajes, anuncios, descripciones y contenido creativo.',
    writerPromptLabel: 'Tu texto o instrucción',
    writerPromptPlaceholder: 'Ejemplo: Escribe un correo de lanzamiento para una app bilingüe...',
    generate: 'Generar',
    generating: 'Generando...',
    formatLabel: 'Formato',
    toneLabel: 'Tono',
    lengthLabel: 'Longitud',
    outputLabel: 'Resultado',
    resultPlaceholder: 'Tu respuesta de IA aparecerá aquí.',
    tryAgain: 'Reintentar',
    chatEmptyTitle: 'Inicia una conversación multilingüe',
    chatEmptySubtitle: 'Escribe en árabe, inglés, francés, español o cualquier otro idioma.',
    openConversation: 'Abrir',
    menuOpen: 'Abrir menú',
    menuClose: 'Cerrar menú',
    tools: {
      chat: { name: 'Chat IA', shortDesc: 'Haz preguntas y conversa en cualquier idioma.', promptPlaceholder: 'Haz una pregunta...', ctaLabel: 'Abrir Chat' },
      translator: { name: 'Traductor IA', shortDesc: 'Traducción precisa con detección automática.', promptPlaceholder: 'Texto a traducir...', ctaLabel: 'Traducir' },
      writer: { name: 'Redactor IA', shortDesc: 'Correos, mensajes, anuncios, descripciones y textos.', promptPlaceholder: 'Describe lo que quieres escribir...', ctaLabel: 'Escribir' },
      learning: { name: 'Aprendizaje IA', shortDesc: 'Explica temas, responde dudas y practica idiomas.', promptPlaceholder: '¿Qué tema quieres practicar?', ctaLabel: 'Empezar' },
      ideas: { name: 'Ideas IA', shortDesc: 'Genera ideas de negocio y planes de proyecto.', promptPlaceholder: 'Describe tu meta o proyecto...', ctaLabel: 'Generar' },
      summarizer: { name: 'Resumidor IA', shortDesc: 'Resume textos largos en puntos claros.', promptPlaceholder: 'Pega el texto a resumir...', ctaLabel: 'Resumir' },
      rewriter: { name: 'Reescritor IA', shortDesc: 'Mejora el tono y la claridad manteniendo tu idea.', promptPlaceholder: 'Pega el texto a reescribir...', ctaLabel: 'Reescribir' },
      explainer: { name: 'Explicador IA', shortDesc: 'Explica temas complejos de forma sencilla.', promptPlaceholder: 'Escribe un concepto para simplificar...', ctaLabel: 'Explicar' },
    },
  },
};
