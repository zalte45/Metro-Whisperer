import type { LanguageCode } from "./types";

export interface LanguageOption {
  code: LanguageCode;
  shortCode: string;
  native: string;
  name: string;
  sample: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  {
    code: "mr",
    shortCode: "MR",
    native: "मराठी",
    name: "Marathi",
    sample: "पुढील स्थानक शिवाजीनगर आहे.",
  },
  {
    code: "hi",
    shortCode: "HI",
    native: "हिंदी",
    name: "Hindi",
    sample: "अगला स्टेशन शिवाजीनगर है।",
  },
  {
    code: "en",
    shortCode: "EN",
    native: "English",
    name: "English",
    sample: "Next station is Shivajinagar.",
  },
];

export const STAFF_INSTRUCTION_LINE: Record<LanguageCode, string> = {
  en: "Follow instructions from metro staff.",
  hi: "मेट्रो कर्मचारियों के निर्देशों का पालन करें।",
  mr: "मेट्रो कर्मचाऱ्यांच्या सूचनांचे पालन करा.",
};

export const POSSIBLE_EMERGENCY_HEADLINE: Record<LanguageCode, string> = {
  en: "Possible important announcement. Check displays or ask metro staff.",
  hi: "संभवतः महत्वपूर्ण घोषणा। डिस्प्ले देखें या मेट्रो कर्मचारियों से पूछें।",
  mr: "संभाव्य महत्त्वाची घोषणा. डिस्प्ले पहा किंवा मेट्रो कर्मचाऱ्यांना विचारा.",
};

export const UNCLEAR_HEADLINE: Record<LanguageCode, string> = {
  en: "Couldn't understand. Please check with metro staff.",
  hi: "समझ नहीं आया। कृपया मेट्रो कर्मचारियों से जांचें।",
  mr: "समजू शकले नाही. कृपया मेट्रो कर्मचाऱ्यांकडे चौकशी करा.",
};

export const UI_STRINGS: Record<
  LanguageCode,
  {
    languageName: string;
    listeningActive: string;
    listeningSpeech: string;
    listeningPaused: string;
    listeningNeedsMic: string;
    listeningOffline: string;
    startListening: string;
    stopListening: string;
    offlineBannerTitle: string;
    offlineBannerBody: string;
    connectionErrorBanner: string;
    backgroundPausedBanner: string;
    micPermissionBanner: string;
    dismiss: string;
    acknowledge: string;
    keepListening: string;
    continueListening: string;
    checkStaffReminder: string;
    emergencyBannerLabel: string;
    possibleBannerLabel: string;
    changeBannerLabel: string;
    unclearBannerLabel: string;
    routineLabel: string;
    endJourney: string;
    captionedInLabel: string;
    noCaptionsYet: string;
  }
> = {
  en: {
    languageName: "English",
    listeningActive: "Listening for announcements",
    listeningSpeech: "Announcement in progress…",
    listeningPaused: "Listening paused",
    listeningNeedsMic: "Microphone permission needed",
    listeningOffline: "No connection — captions paused",
    startListening: "Start listening",
    stopListening: "Stop",
    offlineBannerTitle: "No connection. Captions paused.",
    offlineBannerBody: "Please check displays or ask metro staff.",
    connectionErrorBanner: "Connection problem. Captions paused. Please check displays or ask metro staff.",
    backgroundPausedBanner: "Listening pauses when the screen is off or the app is in the background.",
    micPermissionBanner: "Microphone permission needed to listen for metro announcements.",
    dismiss: "Dismiss alert",
    acknowledge: "I understand",
    keepListening: "Keep listening",
    continueListening: "Continue listening",
    checkStaffReminder: "Check displays or ask metro staff.",
    emergencyBannerLabel: "CONFIRMED IMPORTANT ANNOUNCEMENT",
    possibleBannerLabel: "POSSIBLE IMPORTANT ANNOUNCEMENT",
    changeBannerLabel: "JOURNEY CHANGE",
    unclearBannerLabel: "UNCLEAR ANNOUNCEMENT",
    routineLabel: "ROUTINE",
    endJourney: "End journey",
    captionedInLabel: "Captioned in English",
    noCaptionsYet: "Waiting for the first metro announcement",
  },
  hi: {
    languageName: "हिंदी",
    listeningActive: "घोषणाओं के लिए सुन रहा है",
    listeningSpeech: "घोषणा जारी है…",
    listeningPaused: "सुनना रुका हुआ है",
    listeningNeedsMic: "माइक्रोफ़ोन अनुमति आवश्यक है",
    listeningOffline: "कनेक्शन नहीं है — कैप्शन रुके हैं",
    startListening: "सुनना शुरू करें",
    stopListening: "रोकें",
    offlineBannerTitle: "कनेक्शन नहीं है। कैप्शन रुके हैं।",
    offlineBannerBody: "कृपया डिस्प्ले देखें या मेट्रो कर्मचारियों से पूछें।",
    connectionErrorBanner: "कनेक्शन की समस्या। कैप्शन रुके हैं। कृपया डिस्प्ले देखें या मेट्रो कर्मचारियों से पूछें।",
    backgroundPausedBanner: "स्क्रीन बंद होने या ऐप बैकग्राउंड में जाने पर सुनना रुक जाता है।",
    micPermissionBanner: "मेट्रो घोषणाएं सुनने के लिए माइक्रोफ़ोन अनुमति आवश्यक है।",
    dismiss: "अलर्ट बंद करें",
    acknowledge: "मैं समझ गया",
    keepListening: "सुनते रहें",
    continueListening: "सुनना जारी रखें",
    checkStaffReminder: "डिस्प्ले देखें या मेट्रो कर्मचारियों से पूछें।",
    emergencyBannerLabel: "पुष्ट महत्वपूर्ण घोषणा",
    possibleBannerLabel: "संभावित महत्वपूर्ण घोषणा",
    changeBannerLabel: "यात्रा में बदलाव",
    unclearBannerLabel: "अस्पष्ट घोषणा",
    routineLabel: "सामान्य",
    endJourney: "यात्रा समाप्त करें",
    captionedInLabel: "हिंदी में कैप्शन",
    noCaptionsYet: "पहली मेट्रो घोषणा की प्रतीक्षा है",
  },
  mr: {
    languageName: "मराठी",
    listeningActive: "घोषणांसाठी ऐकत आहे",
    listeningSpeech: "घोषणा सुरू आहे…",
    listeningPaused: "ऐकणे थांबले आहे",
    listeningNeedsMic: "मायक्रोफोन परवानगी आवश्यक आहे",
    listeningOffline: "कनेक्शन नाही — कॅप्शन थांबले आहेत",
    startListening: "ऐकणे सुरू करा",
    stopListening: "थांबवा",
    offlineBannerTitle: "कनेक्शन नाही. कॅप्शन थांबले आहेत.",
    offlineBannerBody: "कृपया डिस्प्ले पहा किंवा मेट्रो कर्मचाऱ्यांना विचारा.",
    connectionErrorBanner: "कनेक्शन समस्या. कॅप्शन थांबले आहेत. कृपया डिस्प्ले पहा किंवा मेट्रो कर्मचाऱ्यांना विचारा.",
    backgroundPausedBanner: "स्क्रीन बंद असताना किंवा अॅप बॅकग्राउंडमध्ये असताना ऐकणे थांबते.",
    micPermissionBanner: "मेट्रो घोषणा ऐकण्यासाठी मायक्रोफोन परवानगी आवश्यक आहे.",
    dismiss: "अलर्ट बंद करा",
    acknowledge: "मला समजले",
    keepListening: "ऐकत रहा",
    continueListening: "ऐकणे सुरू ठेवा",
    checkStaffReminder: "डिस्प्ले पहा किंवा मेट्रो कर्मचाऱ्यांना विचारा.",
    emergencyBannerLabel: "पुष्टी झालेली महत्त्वाची घोषणा",
    possibleBannerLabel: "संभाव्य महत्त्वाची घोषणा",
    changeBannerLabel: "प्रवासात बदल",
    unclearBannerLabel: "अस्पष्ट घोषणा",
    routineLabel: "नेहमीची",
    endJourney: "प्रवास संपवा",
    captionedInLabel: "मराठीत कॅप्शन",
    noCaptionsYet: "पहिल्या मेट्रो घोषणेची प्रतीक्षा आहे",
  },
};

export function getLanguageOption(code: LanguageCode): LanguageOption {
  return LANGUAGE_OPTIONS.find((item) => item.code === code) ?? LANGUAGE_OPTIONS[2];
}
