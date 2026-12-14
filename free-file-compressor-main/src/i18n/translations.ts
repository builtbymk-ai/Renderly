/**
 * Typed translation dictionary.
 *
 * `en` is the source of truth: `TranslationKey` is derived from it, and the
 * other languages are typed as `Record<TranslationKey, string>`, so a missing
 * or misspelled key is a compile error instead of a blank string at runtime.
 */

export type LanguageCode = "en" | "pcm" | "ha";

const en = {
  appTitle: "Renderly",
  appTagline:
    "The multimedia toolkit for quick file compression, conversion and brand logo kit generation.",
  privacyBadge: "100% in your browser",

  step1Label: "Step 1",
  step1Title: "Add images",
  step1Help:
    "Drop up to six images anywhere in the box above, or use the browse button. Then set the smallest size you want each image to end up at.",

  step2Label: "Step 2",
  step2Title: "Compress one by one.",
  step2Help:
    "Images are processed strictly one at a time — each one is compressed as small as it can go without falling below your minimum size. PNGs are converted to JPEG/WebP during compression so they can actually shrink.",

  step3Label: "Step 3",
  step3Title: "Download your optimized files.",
  step3Help:
    "Save each compressed image to your device. As soon as the downloads start, all in-browser memory is revoked and cleared.",

  addImages: "Add images",
  addMore: "Add more images",
  limitReached: "Limit reached (6/6)",
  dropHint: "Drag and drop image files here, or click to browse.",
  selectImagesAria: "Select images",
  removeFileAria: "Remove {name}",

  presets: "Presets",
  minSizeTitle: "Min size",
  minSizeHelp: "Images are shrunk as far as possible without dropping below this size.",
  minSizeSuffix: "{value}KB minimum per image · anything above is allowed",
  targetInputAria: "Target size in KB",

  emptyGrid: "No images yet. Upload up to 6 to get started.",
  maxFilesBadge: "Up to 6 images",

  statusWaiting: "Queued",
  statusWorking: "Working",
  statusDone: "Done",
  statusFailed: "Error",
  compressingLabel: "Compressing",

  originalLabel: "Original",
  finalLabel: "final",

  compressButton: "COMPRESS IMAGES",
  compressingHint: "Compressing images one at a time — keep this tab open.",
  allDoneHint: "All images compressed. Ready to review and download.",
  compressIdleHint: "Compression runs entirely in your browser using the Canvas API.",
  cancelButton: "Stop",
  stoppedHint: "Stopped. Compress again to finish the rest.",
  resetResults: "Reset compression results",
  batchComplete: "All {count} image(s) compressed. Download is ready.",

  downloadButton: "DOWNLOAD COMPRESSED IMAGES",
  downloadLocked: "The download unlocks once every image has finished compressing.",
  downloadsStarted: "Downloads started. All browser memory revoked and cleared.",
  clearAndStartOver: "Clear interface and start over",
  noCompressedYet: "No compressed files yet. Compress first, then download.",
  downloadingCount: "Downloading {count} file(s)...",
  downloadPartial: "{count} image(s) failed to compress and will be skipped.",
  batchFailed: "{count} of {total} image(s) could not be compressed.",
  retryFile: "Retry",
  retryFileAria: "Retry {name}",
  retryFailed: "Retry failed",

  limitWarning:
    "You can upload up to 6 images. This batch has {count} file(s) but only {slots} slot(s) remain.",

  widgetTitle: "Choose language",
  widgetAria: "Choose language",
  widgetClose: "Close",

  toggleDark: "Dark",
  toggleLight: "Light",
  toggleAriaDark: "Switch to dark mode",
  toggleAriaLight: "Switch to light mode",

  arrowStartHere: "Start here",
  arrowNextStep: "Next step",
  arrowPressHere: "Press this",

  modeAria: "App mode",
  modeCompress: "Compress",
  modeBrandKit: "Brand Kit",
  modeConvert: "Convert",

  bkStep1Label: "Step 1",
  bkStep1Title: "Upload your logo.",
  bkStep1Help:
    "One image is all it takes — PNG, SVG, JPG or WebP. A square source of 1024 × 1024px or larger gives the sharpest results.",
  bkUploadCta: "Choose logo",
  bkUploadReplace: "Replace",
  bkUploadRemove: "Remove",
  bkUploadHint: "Drag and drop your logo here, or click to browse.",
  bkUploadAria: "Select a logo image",
  bkMinSizeHint: "No limit on file size. For best results use 1024 × 1024px or larger.",

  bkStep2Label: "Step 2",
  bkStep2Title: "Generate the kit.",
  bkStep2Help:
    "Every icon, logo and splash size is rendered in your browser with the Canvas API. Nothing is uploaded.",
  bkGenerateButton: "GENERATE BRAND KIT",
  bkGenerateHint: "24 files plus favicon.ico and a web manifest, packed into one ZIP.",
  bkUploadFirstHint: "Upload a logo first to unlock generation.",
  bkGeneratingFile: "Generating {name}...",
  bkGeneratingCount: "{done} of {total} files...",
  bkBuildError: "That image could not be read. Try a PNG, JPG, SVG or WebP file.",

  bkStep3Label: "Step 3",
  bkStep3Title: "Download your brand kit.",
  bkStep3Help:
    "One ZIP with every icon, logo and splash screen, ready to drop into your project.",
  bkDownloadButton: "DOWNLOAD BRAND KIT (.ZIP)",
  bkFilesCount: "{count} files",
  bkPrivacyNote: "Your image never leaves your browser. All processing is local.",

  /* Convert media */
  cvDirAria: "Conversion direction",
  cvDirToPdf: "Images → PDF",
  cvDirToImages: "PDF → Images",
  cvPrivacyNote: "100% local. Nothing is uploaded.",

  cvStep1Label: "Step 1",
  cvStep1Title: "Add your files.",
  cvStep1Help:
    "Images become one PDF. A PDF becomes one image per page. Everything is read on your device.",
  cvStep2Label: "Step 2",
  cvStep2Title: "Choose the output.",
  cvStep2Help:
    "Set the sheet, the format and the pages, then convert. Files are handled one at a time so a big batch cannot freeze the tab.",
  cvStep3Label: "Step 3",
  cvStep3Title: "Download the result.",
  cvStep3Help: "Save the PDF, or a numbered ZIP of every page image.",
  cvProgressLabel: "Conversion progress",

  cvAddImagesHint: "Drag and drop images here, or click to browse.",
  cvAddPdfHint: "Drag and drop one PDF here, or click to browse.",
  cvImagesEmpty: "No images yet. Add up to {max} in the order you want them to appear.",
  cvImagesCount: "{count} of {max} images",
  cvPdfPages: "{pages} pages",
  cvPdfReading: "Reading the PDF…",
  cvPdfReplace: "Replace PDF",
  cvPdfRemove: "Remove PDF",
  cvMoveEarlier: "Move {name} earlier",
  cvMoveLater: "Move {name} later",
  cvRemoveImage: "Remove {name}",
  cvTooManyImages: "Up to {max} images per PDF. Extra files were skipped.",

  cvPageSize: "Page size",
  cvPageSizeA4: "A4",
  cvPageSizeLetter: "US Letter",
  cvPageSizeFit: "Fit to image",
  cvPageSizeHelp:
    "A4 is the default document size. Wide photos turn the sheet sideways instead of shrinking.",
  cvMargin: "Margin",
  cvMarginNone: "None",
  cvMarginSmall: "Small",
  cvMarginMedium: "Medium",
  cvMarginHelp: "A margin keeps the photo inside the area most printers can reach.",
  cvImageFormat: "Image format",
  cvFormatPng: "PNG",
  cvFormatJpeg: "JPEG",
  cvFormatWebp: "WebP",
  cvFormatHelp:
    "PNG is sharpest and largest. JPEG is smallest but drops transparency. WebP sits between them.",
  cvResolution: "Resolution",
  cvResolutionStandard: "Standard",
  cvResolutionHigh: "High",
  cvResolutionHelp:
    "Standard is about 144 DPI — fine for screens. High is about 216 DPI, for printing, and roughly doubles the file size.",
  cvPageRange: "Pages",
  cvPageRangePlaceholder: "All — or 1-3, 7",
  cvPageRangeHelp:
    "Leave blank for every page. Ranges keep the original page numbers in the file names.",
  cvPageRangeIgnored: "Ignored: {tokens}",
  cvZipToggle: "Pack into one ZIP",
  cvZipToggleHelp:
    "On: a single download, every image numbered by its page. Off: one download per page — your browser may ask permission first.",

  cvConvertImagesButton: "CONVERT TO PDF",
  cvConvertPdfButton: "CONVERT TO IMAGES",
  cvConvertIdleHint: "Conversion runs in this tab with the Canvas API.",
  cvConvertFirstHint: "Add a file first to unlock conversion.",
  cvConvertRunning: "{done} of {total} pages",
  cvConvertRunningImages: "{done} of {total} images",
  cvStartOver: "Start over",

  cvNotesTitle: "Good to know",
  cvNotesGood: "Works well",
  cvNotesBad: "Watch out",
  cvNoteLocal: "Nothing leaves your browser — no upload, no account, no storage.",
  cvNoteTab: "Keep this tab open until the download starts.",
  cvNoteBrowser: "Needs a current browser (Chrome 119+, Safari 17.4+, Firefox 121+).",

  cvGoodFormats: "JPG, PNG, WebP, GIF and BMP images are accepted.",
  cvGoodOrder: "Page order follows the tiles — the first tile is page 1.",
  cvGoodResolution: "Photos keep their own resolution; only the fit to the page changes.",
  cvBadReencode: "WebP, GIF and BMP are re-encoded to JPEG inside the PDF, so a little quality is lost.",
  cvBadSize: "Photos are embedded at full size, so a long batch makes a large PDF.",
  cvBadBars:
    "A photo whose shape differs from the sheet gets white bars. Use Fit to image to avoid them.",
  cvBadText: "The PDF contains images only — no selectable text, links or OCR.",

  cvGoodRange: "A page range converts only the pages you need.",
  cvGoodNumbering: "Pages keep their real numbers: a range starting at 5 still gives page-05.",
  cvGoodFormatChoice: "PNG for sharp text, JPEG for small files, WebP for both.",
  cvBadRasterize: "Every page becomes a picture: text can no longer be selected, searched or copied.",
  cvBadPassword: "Password-protected PDFs are not supported — remove the password first.",
  cvBadLoad:
    "High resolution roughly doubles file size and is slower on phones. 100 pages per run.",
  cvBadMemory:
    "Very large PDFs can run out of memory on a phone. Convert them in smaller ranges.",

  cvDownloadPdf: "DOWNLOAD PDF",
  cvDownloadZip: "DOWNLOAD ZIP",
  cvDownloadPages: "DOWNLOAD {count} IMAGES",
  cvDownloadPage: "Download page {page}",
  cvResultPdf: "{pages} page(s) · {size}",
  cvResultImages: "{count} image(s) · {size}",

  cvErrorPdfRead: "That file could not be read as a PDF. It may be damaged or not a PDF at all.",
  cvErrorPdfPassword: "This PDF is password protected. Remove the password, then try again.",
  cvErrorGeneric: "Conversion failed. Try fewer pages or a smaller file.",
  cvErrorNoPages: "That range selects no pages. Try something like 1-3, 7.",
  cvErrorTooManyPages: "That is {count} pages. Convert at most {max} per run.",
  cvErrorImages: "One of those images could not be read. Try PNG, JPEG, WebP, GIF or BMP.",
} as const;

export type TranslationKey = keyof typeof en;
export type Dictionary = Record<TranslationKey, string>;
/** Other languages may lag behind English; missing keys fall back to it. */
export type PartialDictionary = Partial<Dictionary>;

export const pcm: PartialDictionary = {
  appTitle: "Renderly",
  appTagline: "Everything dey your browser. Nothing dey go anywhere.",
  privacyBadge: "100% for your browser",

  step1Label: "Step 1",
  step1Title: "Put your photos",
  step1Help:
    "You fit drop reach 6 photos inside the box up there, or press the button make e find them. After that, choose the smallest size wey you want.",

  step2Label: "Step 2",
  step2Title: "Make we compress am one by one.",
  step2Help:
    "We dey do am one by one — no be all at once. Each photo go squeeze reach where e no go pass the smallest size wey you choose. PNG dey turn to JPEG/WebP so e go fit small.",

  step3Label: "Step 3",
  step3Title: "Download your photos wey we don fix.",
  step3Help:
    "Save each photo wey we compress to your phone. Once the download start, we go clear everything from memory.",

  addImages: "Add photos",
  addMore: "Add more photos",
  limitReached: "E don full (6/6)",
  dropHint: "Drag your photos come here, or press am to find photo.",
  selectImagesAria: "Choose photos",
  removeFileAria: "Comot {name}",

  presets: "Quick size",
  minSizeTitle: "Smallest size",
  minSizeHelp: "We go squeeze the photo small well well, but e no go pass this size wey you choose.",
  minSizeSuffix: "{value}KB smallest for each photo",
  targetInputAria: "Target size in KB",

  emptyGrid: "No photo here yet. Add up to 6 make we start.",

  statusWaiting: "E dey wait",
  statusWorking: "E dey work",
  statusDone: "E don finish",
  statusFailed: "E fail",
  compressingLabel: "E dey compress",

  originalLabel: "Before",
  finalLabel: "now",

  compressButton: "COMPRESS AM",
  compressingHint: "We dey compress am one by one — abeg leave this tab open.",
  allDoneHint: "All the photos don finish. You can check am and download.",
  compressIdleHint: "Everything dey happen inside your browser, we no dey send am anywhere.",
  resetResults: "Start compress again",

  downloadButton: "DOWNLOAD AM",
  downloadLocked: "Download go open when all the photos don finish.",
  downloadsStarted: "Download don start. We don clear everything from memory.",
  clearAndStartOver: "Clear everything, make we start again",
  noCompressedYet: "No photo wey we compress yet. Compress first, then download.",
  downloadingCount: "We dey download {count} file(s)...",

  limitWarning:
    "You can only add 6 photos. You put {count} file(s) but only {slots} space remain.",

  widgetTitle: "Which language you wan use?",
  widgetAria: "Choose language",
  widgetClose: "Close am",

  toggleDark: "Dark",
  toggleLight: "Light",
  toggleAriaDark: "Switch go dark mode",
  toggleAriaLight: "Switch go light mode",

  arrowStartHere: "Start from here",
  arrowNextStep: "Next step",
  arrowPressHere: "Press am here",

  /* Convert media */
  modeConvert: "Change am",
  cvDirAria: "Which side you wan convert go",
  cvDirToPdf: "Photos → PDF",
  cvDirToImages: "PDF → Photos",
  cvPrivacyNote: "100% for your browser. Nothing dey go anywhere.",

  cvStep1Label: "Step 1",
  cvStep1Title: "Put your files.",
  cvStep1Help:
    "Photos go join make one PDF. One PDF go turn to one photo for each page. Everything dey happen for your phone.",
  cvStep2Label: "Step 2",
  cvStep2Title: "Choose how e go come out.",
  cvStep2Help:
    "Set the paper size, the format and the pages, then convert am. We dey do am one by one so plenty files no go hang your tab.",
  cvStep3Label: "Step 3",
  cvStep3Title: "Download wetin you convert.",
  cvStep3Help: "Save the PDF, or one ZIP wey carry every page photo with number.",
  cvProgressLabel: "How di change dey go",

  cvAddImagesHint: "Drag your photos come here, or press am to find photo.",
  cvAddPdfHint: "Drag one PDF come here, or press am to find am.",
  cvImagesEmpty: "No photo here yet. Add up to {max}; you go arrange them the way you want.",
  cvImagesCount: "{count} inside {max} photos",
  cvPdfPages: "{pages} pages",
  cvPdfReading: "We dey read the PDF…",
  cvPdfReplace: "Change PDF",
  cvPdfRemove: "Comot PDF",
  cvMoveEarlier: "Move {name} go front",
  cvMoveLater: "Move {name} go back",
  cvRemoveImage: "Comot {name}",
  cvTooManyImages: "Na {max} photos per PDF. We skip the ones wey pass.",

  cvPageSize: "Paper size",
  cvPageSizeA4: "A4",
  cvPageSizeLetter: "US Letter",
  cvPageSizeFit: "Follow the photo size",
  cvPageSizeHelp:
    "A4 na the normal document size. Wide photo go turn the paper go side instead of shrinking am.",
  cvMargin: "Space for edge",
  cvMarginNone: "No space",
  cvMarginSmall: "Small",
  cvMarginMedium: "Medium",
  cvMarginHelp: "Space for edge dey keep the photo inside where most printer fit reach.",
  cvImageFormat: "Image format",
  cvFormatPng: "PNG",
  cvFormatJpeg: "JPEG",
  cvFormatWebp: "WebP",
  cvFormatHelp:
    "PNG dey sharp pass and e big pass. JPEG small pass but e no dey keep transparency. WebP dey middle.",
  cvResolution: "Quality",
  cvResolutionStandard: "Standard",
  cvResolutionHigh: "High",
  cvResolutionHelp:
    "Standard na like 144 DPI — e good for screen. High na like 216 DPI, for printing, and e go almost double the file size.",
  cvPageRange: "Pages",
  cvPageRangePlaceholder: "All — or 1-3, 7",
  cvPageRangeHelp:
    "Leave am empty if na all pages. Range dey keep the real page number inside the file name.",
  cvPageRangeIgnored: "We ignore: {tokens}",
  cvZipToggle: "Pack am inside one ZIP",
  cvZipToggleHelp:
    "On: one download, every photo carry the number of im page. Off: one download for each page — your browser fit ask you first.",

  cvConvertImagesButton: "TURN AM TO PDF",
  cvConvertPdfButton: "TURN AM TO PHOTOS",
  cvConvertIdleHint: "The work dey happen inside this tab with the Canvas API.",
  cvConvertFirstHint: "Put file first before you fit convert.",
  cvConvertRunning: "{done} among {total} pages",
  cvConvertRunningImages: "{done} among {total} photos",
  cvStartOver: "Start again",

  cvNotesTitle: "Good make you know",
  cvNotesGood: "E dey work well",
  cvNotesBad: "Take care",
  cvNoteLocal: "Nothing dey leave your browser — no upload, no account, no storage.",
  cvNoteTab: "Leave this tab open till the download start.",
  cvNoteBrowser: "You need new browser (Chrome 119+, Safari 17.4+, Firefox 121+).",

  cvGoodFormats: "JPG, PNG, WebP, GIF and BMP photos dey work.",
  cvGoodOrder: "The order of the tiles na the page order — first tile na page 1.",
  cvGoodResolution: "Photos keep their own quality; na only how e take enter the page dey change.",
  cvBadReencode:
    "We dey change WebP, GIF and BMP go JPEG inside the PDF, so small quality go lost.",
  cvBadSize: "Photos dey enter the PDF as e be, so plenty photos go make big PDF.",
  cvBadBars:
    "If photo shape no match the paper, white bar go show. Use Follow the photo size so e no show.",
  cvBadText: "The PDF na only photos — you no go fit select text, link or OCR.",

  cvGoodRange: "Range dey convert only the pages wey you need.",
  cvGoodNumbering:
    "Pages dey keep their real number: if you start from 5, e go still show page-05.",
  cvGoodFormatChoice: "PNG for sharp text, JPEG for small file, WebP for the two.",
  cvBadRasterize:
    "Every page go turn to picture: you no go fit select text, search am or copy am.",
  cvBadPassword: "PDF wey get password no dey work — comot the password first.",
  cvBadLoad: "High quality go almost double the file size and e slow for phone. 100 pages at once.",
  cvBadMemory: "Very big PDF fit finish memory for phone. Convert am in small small range.",

  cvDownloadPdf: "DOWNLOAD PDF",
  cvDownloadZip: "DOWNLOAD ZIP",
  cvDownloadPages: "DOWNLOAD {count} PHOTOS",
  cvDownloadPage: "Download page {page}",
  cvResultPdf: "{pages} page(s) · {size}",
  cvResultImages: "{count} photo(s) · {size}",

  cvErrorPdfRead:
    "We no fit read that file as PDF. Maybe e spoil or e no be PDF at all.",
  cvErrorPdfPassword: "This PDF get password. Comot the password, then try again.",
  cvErrorGeneric: "E no work. Try less pages or smaller file.",
  cvErrorNoPages: "That range no pick any page. Try like 1-3, 7.",
  cvErrorTooManyPages: "That one na {count} pages. You fit convert {max} at once.",
  cvErrorImages:
    "We no fit read one of those photos. Try PNG, JPEG, WebP, GIF or BMP.",
};

export const ha: PartialDictionary = {
  appTitle: "Renderly",
  appTagline: "Komai yana aiki a nan a wayarka. Babu files dinku da muke ajewa a wurin mu.",
  privacyBadge: "100% a wayarka",

  step1Label: "Mataki na 1",
  step1Title: "Saka hotunanka",
  step1Help:
    "Ka ja hotunanka zuwa akwatin da ke sama, ko ka taba maɓallin don nema su. Sannan ka zaɓi ƙaramin girma da kake so.",

  step2Label: "Mataki na 2",
  step2Title: "To, yanzu mu rage su.",
  step2Help:
    "Muna rage su ɗaya bayan ɗaya — ba duka a lokaci ɗaya ba. Kowane hoto za a rage shi sosai, amma ba zai sauka ƙasa da girman da ka zaɓa ba. Hoton PNG yana juya zuwa JPEG/WebP don ya rage.",

  step3Label: "Mataki na 3",
  step3Title: "Sauke hotunanka da aka rage.",
  step3Help:
    "Ajiye kowane hoto da aka rage a wayarka. Da zarar an fara saukewa, za mu share komai daga memory.",

  addImages: "Zaɓi Hotuna",
  addMore: "Ƙara Ƙarin Hotuna",
  limitReached: "Ya cika — 6 daga 6",
  dropHint: "Ka ja hotunanka zuwa nan, ko ka taba nan don nema su.",
  selectImagesAria: "Zaɓi hotuna",
  removeFileAria: "Cire {name}",

  presets: "Zaɓin sauri",
  minSizeTitle: "Mafi ƙaramin girma",
  minSizeHelp: "Za mu rage hoton sosai — amma ba zai sauka ƙasa da girman da ka zaɓa ba.",
  minSizeSuffix: "{value}KB mafi ƙarami ga kowane hoto",
  targetInputAria: "Girman da ake so a KB",

  emptyGrid: "Babu hoto a nan tukuna. Taba nan ka kawo har guda 6 don fara.",

  statusWaiting: "Loading — Jira Kaɗan",
  statusWorking: "Yana aiki",
  statusDone: "Ya gama",
  statusFailed: "Ya kasa",
  compressingLabel: "Ana ragewa",

  originalLabel: "Girman farko",
  finalLabel: "yanzu",

  compressButton: "RAGE SU",
  compressingHint: "Muna rage su ɗaya bayan ɗaya — don Allah a bar wannan shafi a buɗe.",
  allDoneHint: "Duk sun gama! Yanzu ka duba su ka sauke waɗanda kake so.",
  compressIdleHint: "Komai yana aiki a cikin browser naka; ba mu aika ko'ina.",
  resetResults: "Fara Sabon Ragewa",

  downloadButton: "SAUKE SU",
  downloadLocked: "Saukewa zai buɗe ne bayan duk hotuna sun gama.",
  downloadsStarted: "An fara saukewa. Mun share komai daga memory.",
  clearAndStartOver: "Share duka ka fara sabo",
  noCompressedYet: "Babu hoton da aka rage tukuna. Rage su da farko, sannan ka sauke.",
  downloadingCount: "Ana sauke fayiloli {count}...",

  limitWarning:
    "Guda 6 ne kawai zai ɗauka. Ka kawo {count} amma {slots} ne sarari ya rage — sauran ka cire su.",

  widgetTitle: "Zaɓi harshe",
  widgetAria: "Zaɓi harshe",
  widgetClose: "Rufe",

  toggleDark: "Duhu",
  toggleLight: "Haske",
  toggleAriaDark: "Koma duhu",
  toggleAriaLight: "Koma haske",

  arrowStartHere: "Fara a nan",
  arrowNextStep: "Mataki na gaba",
  arrowPressHere: "Danna nan",

  /* Convert media */
  modeConvert: "Canza",
  cvDirAria: "Hanyar canzawa",
  cvDirToPdf: "Hotuna → PDF",
  cvDirToImages: "PDF → Hotuna",
  cvPrivacyNote: "100% a wayarka. Ba a aika komai.",

  cvStep1Label: "Mataki 1",
  cvStep1Title: "Saka fayilolinka.",
  cvStep1Help:
    "Hotuna suna zama PDF ɗaya. PDF ɗaya yana zama hoto ɗaya ga kowane shafi. Komai ana karantawa a wayarka.",
  cvStep2Label: "Mataki 2",
  cvStep2Title: "Zaɓi yadda zai fito.",
  cvStep2Help:
    "Ka sa girman takarda, tsarin da shafukan, sannan ka canza. Muna aiki ɗaya bayan ɗaya don manyan fayiloli ba su daskare shafin.",
  cvStep3Label: "Mataki 3",
  cvStep3Title: "Sauke sakamakon.",
  cvStep3Help: "Ajiye PDF ɗin, ko ZIP mai lamba na kowane hoton shafi.",
  cvProgressLabel: "Ci gaban canzawa",

  cvAddImagesHint: "Ka ja hotunanka zuwa nan, ko ka taba nan don nema su.",
  cvAddPdfHint: "Ka ja PDF ɗaya zuwa nan, ko ka taba nan don nema shi.",
  cvImagesEmpty: "Babu hoto a nan tukuna. Ƙara har {max} a tsarin da kake so su bayyana.",
  cvImagesCount: "{count} daga {max} hotuna",
  cvPdfPages: "shafuka {pages}",
  cvPdfReading: "Ana karanta PDF…",
  cvPdfReplace: "Sauya PDF",
  cvPdfRemove: "Cire PDF",
  cvMoveEarlier: "Matsar da {name} gaba",
  cvMoveLater: "Matsar da {name} baya",
  cvRemoveImage: "Cire {name}",
  cvTooManyImages: "Har hotuna {max} ga kowane PDF. An tsallake sauran fayilolin.",

  cvPageSize: "Girman takarda",
  cvPageSizeA4: "A4",
  cvPageSizeLetter: "US Letter",
  cvPageSizeFit: "Daidai da hoto",
  cvPageSizeHelp:
    "A4 shine girman takarda na yau da kullum. Fadin hoto yana juya takardar gefe maimakon rage shi.",
  cvMargin: "Gefe",
  cvMarginNone: "Babu",
  cvMarginSmall: "Ƙanƙani",
  cvMarginMedium: "Matsakaici",
  cvMarginHelp: "Gefe yana ajiye hoton cikin wurin da yawancin firinta za su iya bugawa.",
  cvImageFormat: "Tsarin hoto",
  cvFormatPng: "PNG",
  cvFormatJpeg: "JPEG",
  cvFormatWebp: "WebP",
  cvFormatHelp:
    "PNG ya fi kaifi kuma ya fi girma. JPEG ya fi ƙanƙanta amma ba ya riƙe bayyanau. WebP yana tsakiyar su.",
  cvResolution: "Inganci",
  cvResolutionStandard: "Daidaito",
  cvResolutionHigh: "Mai girma",
  cvResolutionHelp:
    "Daidaito kusan 144 DPI ne — ya dace da allon waya. Mai girma kusan 216 DPI ne, don bugawa, kuma yana kusan ninka girman fayil.",
  cvPageRange: "Shafuka",
  cvPageRangePlaceholder: "Duka — ko 1-3, 7",
  cvPageRangeHelp:
    "Ka bar shi fanko don duk shafuka. Zango yana riƙe ainihin lambobin shafi a cikin sunan fayil.",
  cvPageRangeIgnored: "An yi watsi da: {tokens}",
  cvZipToggle: "Haɗa cikin ZIP ɗaya",
  cvZipToggleHelp:
    "A kunne: saukewa ɗaya, kowane hoto da lambar shafinsa. A kashe: saukewa ɗaya ga kowane shafi — browser ɗinka zai iya neman izini da farko.",

  cvConvertImagesButton: "MAYAR DA SU ZUWA PDF",
  cvConvertPdfButton: "MAYAR DA SU ZUWA HOTUNA",
  cvConvertIdleHint: "Canzawa tana aiki a wannan shafi da Canvas API.",
  cvConvertFirstHint: "Ka saka fayil da farko kafin canzawa.",
  cvConvertRunning: "{done} daga {total} shafuka",
  cvConvertRunningImages: "{done} daga {total} hotuna",
  cvStartOver: "Fara sabo",

  cvNotesTitle: "Abin sani",
  cvNotesGood: "Yana aiki sosai",
  cvNotesBad: "Ka kula",
  cvNoteLocal: "Babu abin da yake barin browser ɗinka — babu aikawa, babu asusu, babu ajiya.",
  cvNoteTab: "Ka bar wannan shafi a buɗe har saukewa ya fara.",
  cvNoteBrowser: "Yana buƙatar sabon browser (Chrome 119+, Safari 17.4+, Firefox 121+).",

  cvGoodFormats: "Ana karɓar hotunan JPG, PNG, WebP, GIF da BMP.",
  cvGoodOrder: "Tsarin shafuka yana bin fale-falen — fale na farko shine shafi na 1.",
  cvGoodResolution: "Hotuna suna riƙe da ingancinsu; sai dai yadda suka shiga shafin ke canzawa.",
  cvBadReencode:
    "Ana mayar da WebP, GIF da BMP zuwa JPEG cikin PDF, don haka ɗan inganci yana ɓacewa.",
  cvBadSize: "Ana saka hotuna da cikakken girmansu, don haka jeri mai tsawo yana yin babban PDF.",
  cvBadBars:
    "Idan siffar hoto ba ta dace da takardar ba, farin layi yana fitowa. Yi amfani da Daidai da hoto don guje wa hakan.",
  cvBadText: "PDF ɗin hotuna ne kawai — babu rubutun da za a zaɓa, hanyar haɗi ko OCR.",

  cvGoodRange: "Zangon shafuka yana canza shafukan da kake buƙata kawai.",
  cvGoodNumbering: "Shafuka suna riƙe ainihin lambobinsu: zango daga 5 zai ba da page-05.",
  cvGoodFormatChoice: "PNG don kaifi rubutu, JPEG don ƙananan fayiloli, WebP don duka biyu.",
  cvBadRasterize: "Kowane shafi yana zama hoto: ba za a iya zaɓan rubutu, bincike ko kwafa ba.",
  cvBadPassword: "Ba a tallafa wa PDF mai kalmar sirri — ka cire kalmar sirri da farko.",
  cvBadLoad:
    "Inganci mai girma yana kusan ninka girman fayil kuma yana jinkiri a waya. Shafuka 100 a kowane lokaci.",
  cvBadMemory:
    "Manyan PDF sosai na iya ƙarewar memory a waya. Ka canza su cikin ƙananan zango.",

  cvDownloadPdf: "SAUKE PDF",
  cvDownloadZip: "SAUKE ZIP",
  cvDownloadPages: "SAUKE HOTUNA {count}",
  cvDownloadPage: "Sauke shafi {page}",
  cvResultPdf: "shafi {pages} · {size}",
  cvResultImages: "hoto {count} · {size}",

  cvErrorPdfRead:
    "Ba a iya karanta wannan fayil ɗin a matsayin PDF ba. Watakila ya lalace ko ba PDF ba ne.",
  cvErrorPdfPassword: "Wannan PDF ɗin yana da kalmar sirri. Ka cire kalmar sirri, sannan ka sake gwadawa.",
  cvErrorGeneric: "Canzawa ta kasa. Ka gwada ƙananan shafuka ko ƙaramin fayil.",
  cvErrorNoPages: "Wannan zangon bai zaɓi kowane shafi ba. Ka gwada kamar 1-3, 7.",
  cvErrorTooManyPages: "Wannan shafuka {count} ne. Ka canza aƙalla {max} a kowane lokaci.",
  cvErrorImages: "Ba a iya karanta ɗaya daga cikin hotunan ba. Ka gwada PNG, JPEG, WebP, GIF ko BMP.",
};

const withFallback = (dictionary: PartialDictionary): Dictionary => ({ ...en, ...dictionary });

export const translations: Record<LanguageCode, Dictionary> = {
  en,
  pcm: withFallback(pcm),
  ha: withFallback(ha),
};

export interface LanguageMeta {
  code: LanguageCode;
  /** Label always rendered in its own language. */
  label: string;
  short: string;
  /** ISO 639 code applied to <html lang>. */
  htmlLang: string;
}

export const LANGUAGES: LanguageMeta[] = [
  { code: "en", label: "English (US)", short: "EN", htmlLang: "en" },
  { code: "pcm", label: "English [Pidgin] (NG)", short: "PCM", htmlLang: "pcm" },
  { code: "ha", label: "Hausa (NG)", short: "HA", htmlLang: "ha" },
];

export const DEFAULT_LANGUAGE: LanguageCode = "en";
