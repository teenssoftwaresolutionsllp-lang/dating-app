import { en } from "@/i18n/locales/en";
import { te } from "@/i18n/locales/te";
import i18n from "@/i18n";

export type TranslationFn = any;

const NATURE_KEY_MAP: Record<string, string> = {
  Caring: "onboarding.steps.nature.caring",
  "Fun & Funny": "onboarding.steps.nature.funFunny",
  Peaceful: "onboarding.steps.nature.peaceful",
  "Deep Talks": "onboarding.steps.nature.deepTalks",
  Romantic: "onboarding.steps.nature.romantic",
  Adventurous: "onboarding.steps.nature.adventurous",
  Classy: "onboarding.steps.nature.classy",
  Chill: "onboarding.steps.nature.chill",
  Positive: "onboarding.steps.nature.positive",
  Creative: "onboarding.steps.nature.creative",
};

const LOOKING_FOR_KEY_MAP: Record<string, string> = {
  "Serious Relationship": "common.lookingFor.seriousRelationship",
  "Meaningful Connection": "common.lookingFor.meaningfulConnection",
  "Long-term Partner": "common.lookingFor.longTermPartner",
  "Marriage / Matrimony": "common.lookingFor.marriage",
  "Casual Dating": "common.lookingFor.casualDating",
  "New Friends": "common.lookingFor.newFriends",
  "Open to Explore": "common.lookingFor.openToExplore",
  "Something casual": "onboarding.steps.lookingFor.casual",
  "A serious relationship": "onboarding.steps.lookingFor.serious",
  "Long – term relationship": "onboarding.steps.lookingFor.longTerm",
  Marriage: "onboarding.steps.lookingFor.marriage",
  "Still figuring it out": "onboarding.steps.lookingFor.figuringOut",
};

const LOOKING_FOR_DESC_MAP: Record<string, string> = {
  "Serious Relationship": "editScreens.lookingFor.options.seriousRelationshipDesc",
  "Meaningful Connection": "editScreens.lookingFor.options.meaningfulConnectionDesc",
  "Long-term Partner": "editScreens.lookingFor.options.longTermPartnerDesc",
  "Marriage / Matrimony": "editScreens.lookingFor.options.marriageDesc",
  "Casual Dating": "editScreens.lookingFor.options.casualDatingDesc",
  "New Friends": "editScreens.lookingFor.options.newFriendsDesc",
  "Open to Explore": "editScreens.lookingFor.options.openToExploreDesc",
};

const INTEREST_KEY_MAP: Record<string, string> = {
  Music: "common.interests.music",
  Movies: "common.interests.movies",
  Travel: "common.interests.travel",
  Concerts: "common.interests.concerts",
  Nature: "common.interests.nature",
  Dance: "common.interests.dance",
  Food: "common.interests.food",
  Fitness: "common.interests.fitness",
  Gaming: "common.interests.gaming",
  Books: "common.interests.books",
  Sports: "common.interests.sports",
  Cooking: "common.interests.cooking",
  Photography: "common.interests.photography",
  Art: "common.interests.art",
  Pets: "common.interests.pets",
  Hiking: "common.interests.hiking",
  "Hiking & Outdoors": "common.interests.hiking_outdoors",
  "Coffee & Cafes": "common.interests.coffee_cafes",
  "Cooking & Foodie": "common.interests.cooking_foodie",
  "Live Music & Concerts": "common.interests.live_music_concerts",
  "Fitness & Gym": "common.interests.fitness_gym",
  "Reading & Books": "common.interests.reading_books",
  "Tech & Coding": "common.interests.tech_coding",
  "Travel & Backpacking": "common.interests.travel_backpacking",
  "Gaming & Esports": "common.interests.gaming_esports",
  "Yoga & Meditation": "common.interests.yoga_meditation",
  "Art & Museums": "common.interests.art_museums",
  "Movies & Cinema": "common.interests.movies_cinema",
  "Art & Design": "common.interests.art_design",
  Coding: "common.interests.tech_coding",
  Coffee: "common.interests.coffee_cafes",
  Yoga: "common.interests.yoga_meditation",
};

const EDUCATION_KEY_MAP: Record<string, string> = {
  "Graduation / B.Tech": "common.educationLevels.graduationBtech",
  "Master / M.Tech / MBA": "common.educationLevels.masterMtechMba",
  "Doctorate / Ph.D": "common.educationLevels.doctoratePhd",
  "Diploma / Vocational": "common.educationLevels.diplomaVocational",
  "High School": "common.educationLevels.highSchool",
  Bachelors: "common.educationLevels.bachelors",
  Masters: "common.educationLevels.masters",
  PhD: "common.educationLevels.phd",
  "Bachelors - B.Tech": "common.educationLevels.bachelorsBtech",
};

const RELIGION_KEY_MAP: Record<string, string> = {
  Hindu: "common.religions.hindu",
  Muslim: "common.religions.muslim",
  Christian: "common.religions.christian",
  Sikh: "common.religions.sikh",
  Jain: "common.religions.jain",
  Buddhist: "common.religions.buddhist",
  Parsi: "common.religions.parsi",
  Jewish: "common.religions.jewish",
  "Spiritual - not religious": "common.religions.spiritual_not_religious",
  "No Religion / Atheist": "common.religions.noReligion",
  "Open to all": "common.religions.open_to_all",
  Agnostic: "common.religions.agnostic",
  Atheist: "common.religions.atheist",
  "Parsi / Zoroastrian": "common.religions.parsi_zoroastrian",
  "Atheist / Agnostic": "common.religions.atheist_agnostic",
  Other: "common.religions.other",
};

const RELATIONSHIP_STATUS_KEY_MAP: Record<string, string> = {
  Single: "onboarding.steps.relationship.single",
  "Never Married": "onboarding.steps.relationship.neverMarried",
  Divorced: "onboarding.steps.relationship.divorced",
  Separated: "onboarding.steps.relationship.separated",
  "Awaiting Divorce": "onboarding.steps.relationship.awaitingDivorce",
  Widowed: "onboarding.steps.relationship.widowed",
  "In a Relationship": "onboarding.steps.relationship.inRelationship",
  Married: "onboarding.steps.relationship.married",
  "Prefer not to say": "onboarding.steps.relationship.preferNotToSay",
};

const LIFESTYLE_KEY_MAP: Record<string, string> = {
  Vegetarian: "onboarding.steps.foodPreference.vegetarian",
  "Non-Vegetarian": "onboarding.steps.foodPreference.nonVegetarian",
  Eggetarian: "onboarding.steps.foodPreference.eggetarian",
  Vegan: "onboarding.steps.foodPreference.vegan",
  Pescatarian: "onboarding.steps.foodPreference.pescatarian",
  Jain: "onboarding.steps.foodPreference.jain",
  "Foodie / Veg": "onboarding.steps.foodPreference.foodieVeg",
  "Foodie / Anything": "onboarding.steps.foodPreference.foodie",
  Never: "onboarding.steps.lifestyle.never",
  Socially: "onboarding.steps.lifestyle.socially",
  Regularly: "onboarding.steps.lifestyle.regularly",
  Occasionally: "onboarding.steps.lifestyle.occasionally",
  "Planning to quit": "onboarding.steps.lifestyle.planningToQuit",
  "Non-drinker": "onboarding.steps.lifestyle.nonDrinker",
  "Non-smoker": "onboarding.steps.lifestyle.nonSmoker",
  "Trying to quit": "onboarding.steps.lifestyle.tryingToQuit",
  Frequently: "onboarding.steps.lifestyle.frequently",
  No: "onboarding.steps.lifestyle.no",
};

const LANGUAGE_KEY_MAP: Record<string, string> = {
  English: "onboarding.languageSelection.english",
  Telugu: "onboarding.languageSelection.telugu",
  Hindi: "onboarding.languageSelection.hindi",
};

export function getNatureLabel(trait: string, t?: TranslationFn): string {
  if (!trait) return "";
  const key = NATURE_KEY_MAP[trait];
  if (!key || !t) return trait;
  const translated = t(key);
  return translated && translated !== key ? translated : trait;
}

export function getNatureTeluguAndEnglish(
  trait: string,
  t?: TranslationFn,
): { telugu: string; english: string } {
  if (!trait) return { telugu: "", english: "" };
  const trimmed = trait.trim();
  let key = NATURE_KEY_MAP[trimmed];
  if (!key) {
    for (const [k, v] of Object.entries(NATURE_KEY_MAP)) {
      if (k.toLowerCase() === trimmed.toLowerCase()) {
        key = v;
        break;
      }
    }
  }

  const rawTelugu = key && t ? t(key) : trimmed;
  let telugu = rawTelugu;
  let english = trimmed;

  const match = rawTelugu.match(/^(.*?)\s*\(([^)]+)\)$/);
  if (match) {
    telugu = match[1].trim();
    english = match[2].trim();
  } else if (key) {
    const enKey = key.replace("onboarding.steps.nature.", "");
    const enVal = (en.onboarding?.steps?.nature as Record<string, string>)?.[enKey];
    if (enVal) {
      english = enVal;
    }
  }

  return { telugu, english };
}

export function getLookingForLabel(option: string, t?: TranslationFn): string {
  if (!option) return "";
  const key = LOOKING_FOR_KEY_MAP[option];
  if (!key || !t) return option;
  const translated = t(key);
  return translated && translated !== key ? translated : option;
}

export function getLookingForDesc(option: string, t?: TranslationFn, fallback?: string): string {
  if (!option) return fallback || "";
  const key = LOOKING_FOR_DESC_MAP[option];
  if (!key || !t) return fallback || option;
  const translated = t(key);
  return translated && translated !== key ? translated : fallback || option;
}

export function getInterestLabel(interest: string, t?: TranslationFn): string {
  if (!interest) return "";
  if (!t) return interest;

  const trimmed = interest.trim();
  let key = INTEREST_KEY_MAP[trimmed];
  if (!key) {
    for (const [k, v] of Object.entries(INTEREST_KEY_MAP)) {
      if (k.toLowerCase() === trimmed.toLowerCase()) {
        key = v;
        break;
      }
    }
  }

  if (!key) {
    key = `common.interests.${trimmed.toLowerCase().replace(/[\s&/–-]+/g, "_")}`;
  }

  const translated = t(key);
  if (translated && translated !== key) {
    return translated;
  }

  const simpleKey = `common.interests.${trimmed.toLowerCase()}`;
  const simpleTranslated = t(simpleKey);
  if (simpleTranslated && simpleTranslated !== simpleKey) {
    return simpleTranslated;
  }

  return interest;
}

export function getInterestEnglishLabel(interest: string): string {
  if (!interest) return "";
  const trimmed = interest.trim();

  // 1. Exact match in INTEREST_KEY_MAP keys
  if (INTEREST_KEY_MAP[trimmed]) {
    const key = INTEREST_KEY_MAP[trimmed].replace("common.interests.", "");
    return (en.common.interests as Record<string, string>)[key] || trimmed;
  }

  // 2. Case-insensitive match in INTEREST_KEY_MAP keys
  for (const [engName] of Object.entries(INTEREST_KEY_MAP)) {
    if (engName.toLowerCase() === trimmed.toLowerCase()) {
      return engName;
    }
  }

  // 3. Reverse lookup if interest is a Telugu label in te.common.interests
  for (const [k, val] of Object.entries(te.common.interests as Record<string, string>)) {
    if (val.trim() === trimmed || val.toLowerCase().trim() === trimmed.toLowerCase()) {
      return (en.common.interests as Record<string, string>)[k] || trimmed;
    }
  }

  // 4. Slug lookup in en.common.interests
  const slug = trimmed.toLowerCase().replace(/[\s&/–-]+/g, "_");
  if ((en.common.interests as Record<string, string>)[slug]) {
    return (en.common.interests as Record<string, string>)[slug];
  }

  return trimmed;
}

export function getEducationLabel(val?: string, t?: TranslationFn): string {
  if (!val) return "";
  if (!t) return val;
  const trimmed = val.trim();

  // 1. Direct match in EDUCATION_KEY_MAP
  let key = EDUCATION_KEY_MAP[trimmed];
  if (!key) {
    for (const [k, v] of Object.entries(EDUCATION_KEY_MAP)) {
      if (k.toLowerCase() === trimmed.toLowerCase()) {
        key = v;
        break;
      }
    }
  }
  if (key) {
    const translated = t(key);
    if (translated && translated !== key) return translated;
  }

  // 2. Compound "Qualification - Study" format e.g. "High School - Diploma"
  if (trimmed.includes(" - ")) {
    const parts = trimmed.split(" - ").map((p) => p.trim());
    const translatedParts = parts.map((part) => {
      let pKey = EDUCATION_KEY_MAP[part];
      if (!pKey) {
        for (const [k, v] of Object.entries(EDUCATION_KEY_MAP)) {
          if (k.toLowerCase() === part.toLowerCase()) {
            pKey = v;
            break;
          }
        }
      }
      if (pKey) {
        const trans = t(pKey);
        if (trans && trans !== pKey) return trans;
      }

      // Check career qualification keys
      const qualKey = `onboarding.steps.career.${part.toLowerCase().replace(/[\s\/-]+/g, '')}`;
      const qualTrans = t(qualKey);
      if (qualTrans && qualTrans !== qualKey) return qualTrans;

      // Handle specific studies like Diploma
      if (part.toLowerCase() === "diploma") {
        const dKey = "common.educationLevels.diplomaVocational";
        const dTrans = t(dKey);
        if (dTrans && dTrans !== dKey) {
          return dTrans.split(/[\/\-–]/)[0].trim();
        }
      }
      return part;
    });
    return translatedParts.join(" - ");
  }

  return val;
}

export function getReligionLabel(val?: string, t?: TranslationFn): string {
  if (!val) return "";
  const trimmed = val.trim();
  let key = RELIGION_KEY_MAP[trimmed];
  if (!key) {
    for (const [k, v] of Object.entries(RELIGION_KEY_MAP)) {
      if (k.toLowerCase() === trimmed.toLowerCase()) {
        key = v;
        break;
      }
    }
  }
  if (!key) {
    key = `common.religions.${trimmed.toLowerCase().replace(/[\s\/-]+/g, "_")}`;
  }
  if (!t) return val;
  const translated = t(key);
  return translated && translated !== key ? translated : val;
}

export function getRelationshipLabel(val?: string, t?: TranslationFn): string {
  if (!val) return "";
  const trimmed = val.trim();
  let key = RELATIONSHIP_STATUS_KEY_MAP[trimmed];
  if (!key) {
    for (const [k, v] of Object.entries(RELATIONSHIP_STATUS_KEY_MAP)) {
      if (k.toLowerCase() === trimmed.toLowerCase()) {
        key = v;
        break;
      }
    }
  }
  if (!key) {
    const camel = trimmed
      .toLowerCase()
      .replace(/[\s\/-]+(.)/g, (_, c) => c.toUpperCase());
    key = `onboarding.steps.relationship.${camel}`;
  }
  if (!t) return val;
  const translated = t(key);
  return translated && translated !== key ? translated : val;
}

export function getFoodPreferenceLabel(val?: string, t?: TranslationFn): string {
  if (!val) return "";
  const trimmed = val.trim();
  let key = LIFESTYLE_KEY_MAP[trimmed];
  if (!key) {
    for (const [k, v] of Object.entries(LIFESTYLE_KEY_MAP)) {
      if (k.toLowerCase() === trimmed.toLowerCase()) {
        key = v;
        break;
      }
    }
  }
  if (!key || !t) return val;
  const translated = t(key);
  return translated && translated !== key ? translated : val;
}

export function getDrinkingLabel(val?: string, t?: TranslationFn): string {
  if (!val) return "";
  const trimmed = val.trim();
  let key = LIFESTYLE_KEY_MAP[trimmed];
  if (!key) {
    for (const [k, v] of Object.entries(LIFESTYLE_KEY_MAP)) {
      if (k.toLowerCase() === trimmed.toLowerCase()) {
        key = v;
        break;
      }
    }
  }
  if (!key || !t) return val;
  const translated = t(key);
  return translated && translated !== key ? translated : val;
}

export function getSmokingLabel(val?: string, t?: TranslationFn): string {
  if (!val) return "";
  const trimmed = val.trim();
  let key = LIFESTYLE_KEY_MAP[trimmed];
  if (!key) {
    for (const [k, v] of Object.entries(LIFESTYLE_KEY_MAP)) {
      if (k.toLowerCase() === trimmed.toLowerCase()) {
        key = v;
        break;
      }
    }
  }
  if (!key || !t) return val;
  const translated = t(key);
  return translated && translated !== key ? translated : val;
}

export function getLanguagesLabel(val?: string, t?: TranslationFn): string {
  if (!val) return "";
  if (!t) return val;
  return val
    .split(",")
    .map((item) => {
      const trimmed = item.trim();
      const directKey = `common.languages.${trimmed.toLowerCase()}`;
      const directTrans = t(directKey);
      if (directTrans && directTrans !== directKey) return directTrans;
      const key = LANGUAGE_KEY_MAP[trimmed];
      if (!key) return trimmed;
      const translated = t(key);
      return translated && translated !== key ? translated : trimmed;
    })
    .join(", ");
}

const PROFESSION_KEY_MAP: Record<string, string> = {
  "Software Engineer": "common.professions.softwareEngineer",
  Designer: "common.professions.designer",
  Doctor: "common.professions.doctor",
  Teacher: "common.professions.teacher",
  "Business Owner": "common.professions.businessOwner",
  Manager: "common.professions.manager",
  Marketing: "common.professions.marketing",
  Architect: "common.professions.architect",
  Accountant: "common.professions.accountant",
  Consultant: "common.professions.consultant",
  Entrepreneur: "common.professions.entrepreneur",
  "Financial Analyst": "common.professions.financialAnalyst",
  Lawyer: "common.professions.lawyer",
  Nurse: "common.professions.nurse",
  "Product Manager": "common.professions.productManager",
  Researcher: "common.professions.researcher",
  Student: "common.professions.student",
  Freelancing: "common.professions.freelancing",
  Others: "common.professions.others",
  Other: "common.professions.other",
  Professional: "common.professions.professional",
};

export function getProfessionLabel(val?: string, t?: TranslationFn): string {
  if (!val) return "";
  if (!t) return val;
  const trimmed = val.trim();
  const directKey = PROFESSION_KEY_MAP[trimmed];
  if (directKey) {
    const translated = t(directKey);
    if (translated && translated !== directKey) return translated;
  }
  const snakeKey = "common.professions." + trimmed.toLowerCase().replace(/[\s\/-]+/g, "_");
  const snakeTranslated = t(snakeKey);
  if (snakeTranslated && snakeTranslated !== snakeKey) return snakeTranslated;

  const camelKey =
    "common.professions." +
    trimmed
      .toLowerCase()
      .replace(/[\s\/-]+(.)/g, (_, c) => c.toUpperCase());
  const camelTranslated = t(camelKey);
  if (camelTranslated && camelTranslated !== camelKey) return camelTranslated;

  return trimmed;
}

export function getLocalizedErrorMessage(err: unknown, customT?: TranslationFn): string {
  const activeT = customT || i18n.t.bind(i18n);
  const currentLang = i18n.language || "en";
  const isEn = currentLang === "en" || currentLang.startsWith("en");

  let code = "";
  let msg = "";

  if (typeof err === "string") {
    msg = err;
  } else if (err && typeof err === "object") {
    code =
      (err as any).code ||
      (err as any)?.data?.code ||
      (err as any)?.response?.data?.code ||
      "";
    msg =
      (err as any).rawMessage ||
      (err as any).message ||
      (err as any)?.data?.message ||
      (err as any)?.response?.data?.message ||
      "";
  }

  const trimmed = msg.trim();
  const lower = trimmed.toLowerCase();
  const extractCooldownSeconds = () => {
    const rawSec =
      (err as any)?.remainingSeconds ??
      (err as any)?.data?.remainingSeconds ??
      (err as any)?.data?.errors?.remainingSeconds ??
      trimmed.match(/(\d+)\s*second/i)?.[1];
    return rawSec !== undefined && rawSec !== null ? String(rawSec) : "30";
  };

  // 1. Direct Error Codes (from AI validator / backend)
  if (code === "INVALID_OTP") return activeT("errors.invalidOtp");
  if (code === "OTP_MAX_ATTEMPTS_EXCEEDED") return activeT("errors.otpAttemptsExceeded");
  if (code === "OTP_EXPIRED" || code === "OTP_NOT_FOUND") return activeT("errors.otpExpired");
  if (code === "OTP_COOLDOWN_ACTIVE") {
    return activeT("errors.otpCooldownWait", { seconds: extractCooldownSeconds() });
  }
  if (code === "NO_FACE_DETECTED") return activeT("errors.noFaceDetected");
  if (code === "FACE_MISMATCH" || code === "MAIN_PROFILE_MISMATCH") return activeT("errors.faceMismatch");
  if (code === "GROUP_PHOTO_NOT_ALLOWED") return activeT("errors.groupPhotoNotAllowed");
  if (code === "AI_EDITED_IMAGE_NOT_SUPPORTED") return activeT("errors.aiEditedNotAllowed");
  if (code === "AI_GENERATED_IMAGE_NOT_SUPPORTED") return activeT("errors.aiGeneratedNotSupported");
  if (code === "UNSAFE_CONTENT_DETECTED") return activeT("errors.unsafePhotoNotAllowed");
  if (code === "AI_DETECTOR_UNAVAILABLE") return activeT("errors.aiDetectorUnavailable");
  if (code === "INVALID_PRIMARY_PHOTO") return activeT("errors.soloPhotoRequired");
  if (code === "NOT_A_GOVERNMENT_ID" || code === "INVALID_KYC_DOCUMENT") return activeT("errors.invalidGovId");
  if (code === "INVALID_SELFIE") return activeT("errors.invalidSelfie");
  if (code === "INVALID_SELFIE_QUALITY" || code === "INVALID_PHOTO_QUALITY" || code === "INVALID_PROFILE_PHOTO" || code === "INVALID_PHOTO") return activeT("errors.lowQualityPhoto");
  if (code === "INVALID_KYC_RESOLUTION") return activeT("errors.lowResolutionGovId");
  if (code === "FILE_TOO_LARGE") return activeT("errors.fileTooLarge");
  if (code === "INVALID_IMAGE_FORMAT" || code === "UNSUPPORTED_FILE_TYPE" || code === "UNSUPPORTED_FORMAT") return activeT("errors.invalidFormat");
  if (code === "GALLERY_LIMIT_EXCEEDED") return activeT("profile.gallery.limitReachedMessage");
  if (code === "DIMENSIONS_TOO_SMALL") return activeT("errors.lowResolutionGovId");
  if (code === "INVALID_DOC_TYPE") return activeT("errors.docTypeMismatch");
  if (code === "DOCUMENT_PHOTO_REQUIRED") return activeT("errors.govIdRequired");
  if (code === "SELFIE_PHOTO_REQUIRED") return activeT("errors.selfieRequired");
  if (code === "PHOTO_REQUIRED") return activeT("errors.atLeastOnePhoto");
  if (code === "NETWORK_ERROR") return activeT("errors.networkError");
  if (code === "TIMEOUT") return activeT("errors.uploadTimeout");

  // 2. Pattern Matching on raw error text
  // Network, Connection, Timeout
  if (
    lower.includes("network") ||
    lower.includes("connection") ||
    lower.includes("internet") ||
    lower.includes("offline") ||
    lower.includes("fetch") ||
    lower.includes("econnrefused") ||
    lower.includes("enotfound")
  ) {
    return activeT("errors.networkError");
  }
  if (lower.includes("timed out") || lower.includes("timeout")) {
    return activeT("errors.uploadTimeout");
  }
  if (lower.includes("upload failed") || lower.includes("failed to upload")) {
    return activeT("errors.uploadFailed");
  }

  // AI Image Validation & Selfie Verification
  if (code === "KYC_DOB_MISMATCH" || lower.includes("date of birth mismatch")) {
    const fullMatch = trimmed.match(
      /profile date of birth\s*\(([^)]+)\)\s*does not match the date of birth on your Government ID\s*\(([^)]+)\)/i,
    );
    if (fullMatch) {
      return activeT("onboarding.steps.verification.dobMismatchFull", {
        profileDob: fullMatch[1].trim(),
        docDob: fullMatch[2].trim(),
      });
    }
    const yearMatch = trimmed.match(
      /profile birth year\s*\(([^)]+)\)\s*does not match the Year of Birth on your Government ID\s*\(([^)]+)\)/i,
    );
    if (yearMatch) {
      return activeT("onboarding.steps.verification.dobMismatchYear", {
        profileDob: yearMatch[1].trim(),
        docDob: yearMatch[2].trim(),
      });
    }
    return activeT("onboarding.steps.verification.dobMismatchFallback");
  }
  if (lower.includes("gender mismatch")) {
    const gmMatch = trimmed.match(
      /You selected\s+([A-Za-z]+)\s+in your profile,\s*but uploaded a\s+([A-Za-z]+)\s+(?:live\s+)?(selfie|Government ID)/i,
    );
    if (gmMatch) {
      const expected =
        gmMatch[1].toLowerCase() === "female"
          ? activeT("onboarding.steps.setProfile.female")
          : gmMatch[1].toLowerCase() === "male"
            ? activeT("onboarding.steps.setProfile.male")
            : gmMatch[1];
      const detected =
        gmMatch[2].toLowerCase() === "female"
          ? activeT("onboarding.steps.setProfile.female")
          : gmMatch[2].toLowerCase() === "male"
            ? activeT("onboarding.steps.setProfile.male")
            : gmMatch[2];
      const key = gmMatch[3].toLowerCase().includes("selfie")
        ? "onboarding.steps.verification.genderMismatchSelfie"
        : "onboarding.steps.verification.genderMismatchDoc";
      return activeT(key, { expected, detected });
    }
    return activeT("onboarding.steps.verification.genderMismatchFallback");
  }
  if (lower.includes("ai-edited") || lower.includes("face-altered")) {
    return activeT("errors.aiEditedNotAllowed");
  }
  if (
    lower.includes("ai-generated") ||
    lower.includes("ai generated") ||
    lower.includes("synthetic image")
  ) {
    return activeT("errors.aiGeneratedNotSupported");
  }
  if (lower.includes("group photo")) {
    return activeT("errors.groupPhotoNotAllowed");
  }
  if (lower.includes("violates our safety guidelines")) {
    return activeT("errors.unsafePhotoNotAllowed");
  }
  if (lower.includes("clear solo photo")) {
    return activeT("errors.soloPhotoRequired");
  }
  if (
    lower.includes("face mismatch") ||
    lower.includes("match your verified selfie") ||
    lower.includes("matches your verified selfie")
  ) {
    return activeT("errors.faceMismatch");
  }
  if (
    lower.includes("no human face") ||
    lower.includes("no face detected") ||
    lower.includes("face check")
  ) {
    return activeT("errors.noFaceDetected");
  }
  if (
    lower.includes("invalid selfie") ||
    lower.includes("live selfie") ||
    lower.includes("take a selfie")
  ) {
    return activeT("errors.invalidSelfie");
  }
  if (lower.includes("selfie quality") || lower.includes("low quality selfie")) {
    return activeT("errors.lowQualitySelfie");
  }
  if (
    lower.includes("resolution") ||
    lower.includes("dimensions too small") ||
    lower.includes("100x100") ||
    lower.includes("250x150")
  ) {
    return activeT("errors.lowResolutionGovId");
  }
  if (lower.includes("too small or low quality") || lower.includes("invalid photo quality")) {
    return activeT("errors.lowQualityPhoto");
  }

  // Document Verification & KYC
  if (
    lower.includes("government id") ||
    lower.includes("aadhaar") ||
    lower.includes("pan card") ||
    lower.includes("passport") ||
    lower.includes("driving license") ||
    lower.includes("unrelated photo") ||
    lower.includes("online form") ||
    lower.includes("application form") ||
    lower.includes("not a government")
  ) {
    if (lower.includes("required")) {
      return activeT("errors.govIdRequired");
    }
    return activeT("errors.invalidGovId");
  }
  if (lower.includes("document type") || lower.includes("does not match selected")) {
    return activeT("errors.docTypeMismatch");
  }
  if (lower.includes("both document and selfie") || lower.includes("both required")) {
    return activeT("errors.bothVerificationRequired");
  }
  if (lower.includes("document photo is required")) {
    return activeT("errors.govIdRequired");
  }
  if (lower.includes("selfie photo is required")) {
    return activeT("errors.selfieRequired");
  }

  // File size & format
  if (
    lower.includes("exceeds maximum") ||
    lower.includes("too large") ||
    lower.includes("file size") ||
    lower.includes("10 mb") ||
    lower.includes("15 mb")
  ) {
    return activeT("errors.fileTooLarge");
  }
  if (
    lower.includes("invalid file format") ||
    lower.includes("invalid image format") ||
    lower.includes("only image files") ||
    lower.includes("unsupported") ||
    lower.includes("jpeg, png") ||
    lower.includes("jpeg or png") ||
    lower.includes("webp")
  ) {
    return activeT("errors.invalidFormat");
  }

  // Permissions
  if (lower.includes("camera permission") || (lower.includes("camera") && lower.includes("permission"))) {
    return activeT("errors.cameraPermission");
  }
  if (
    lower.includes("photo library permission") ||
    lower.includes("media library permission") ||
    (lower.includes("permission") && (lower.includes("photo") || lower.includes("media") || lower.includes("gallery")))
  ) {
    return activeT("errors.photoPermission");
  }

  // Photo uploads
  if (
    lower.includes("at least 1 profile photo") ||
    lower.includes("at least 1 photo") ||
    lower.includes("at least one profile photo")
  ) {
    return activeT("errors.atLeastOnePhoto");
  }

  // Calls
  if (lower.includes("busy on another call") || lower.includes("currently busy")) {
    return activeT("errors.userBusy");
  }
  if (
    lower.includes("not available for calls") ||
    lower.includes("is unavailable / offline") ||
    lower.includes("unavailable")
  ) {
    return activeT("errors.userUnavailable");
  }
  if (lower.includes("cannot initiate a call with yourself")) {
    return activeT("errors.cannotCallSelf");
  }
  if (lower.includes("call declined")) {
    return activeT("errors.callDeclined");
  }
  if (lower.includes("call ended")) {
    return activeT("errors.callEnded");
  }
  if (lower.includes("could not initiate call") || lower.includes("call failed")) {
    return activeT("errors.callFailed");
  }

  // Chat & Matching
  if (lower.includes("unable to start chat") || lower.includes("couldn't open chat")) {
    return activeT("errors.unableToStartChat");
  }
  if (lower.includes("match details are unavailable") || lower.includes("couldn't open match")) {
    return activeT("errors.couldntOpenMatch");
  }
  if (lower.includes("couldn't send like") || lower.includes("failed to like")) {
    return activeT("errors.couldntSendLike");
  }
  if (lower.includes("couldn't remove like") || lower.includes("failed to unlike")) {
    return activeT("errors.couldntRemoveLike");
  }

  // Auth & OTP
  if (lower.includes("phone") && (lower.includes("invalid") || lower.includes("10 digits"))) {
    return activeT("errors.phoneInvalid");
  }
  if (lower.includes("phone") && lower.includes("missing")) {
    return activeT("auth.otp.missingPhone");
  }
  const waitMatch = trimmed.match(
    /\b(\d+)\s*(second|seconds|minute|minutes|hour|hours)\b/i,
  );
  if (
    waitMatch &&
    (lower.includes("wait") || lower.includes("otp") || lower.includes("too many"))
  ) {
    if (isEn) return trimmed;
    const count = waitMatch[1];
    const unitRaw = waitMatch[2].toLowerCase();
    if (currentLang.startsWith("te")) {
      const unitTe = unitRaw.startsWith("second")
        ? "సెకన్లు"
        : unitRaw.startsWith("minute")
          ? "నిమిషాలు"
          : "గంటలు";
      return `కొత్త OTP కోసం దయచేసి ${count} ${unitTe} వేచి ఉండండి.`;
    }
    if (currentLang.startsWith("hi")) {
      const unitHi = unitRaw.startsWith("second")
        ? "सेकंड"
        : unitRaw.startsWith("minute")
          ? "मिनट"
          : "घंटे";
      return `नया OTP पाने के लिए कृपया ${count} ${unitHi} प्रतीक्षा करें।`;
    }
  }
  if (lower.includes("maximum otp attempts") || lower.includes("max_attempts")) {
    if (isEn) return trimmed;
    if (currentLang.startsWith("te")) {
      return "OTP ప్రయత్నాల పరిమితి పూర్తయింది. దయచేసి కొత్త OTP పొందండి.";
    }
    if (currentLang.startsWith("hi")) {
      return "अधिकतम OTP प्रयास पूरे हो गए हैं। कृपया नया OTP मांगें।";
    }
  }
  if (lower.includes("otp has expired") || lower.includes("expired")) {
    if (isEn && lower.includes("otp")) return trimmed;
    if (lower.includes("otp")) {
      if (currentLang.startsWith("te")) {
        return "OTP గడువు ముగిసింది. దయచేసి కొత్త OTP పొందండి.";
      }
      if (currentLang.startsWith("hi")) {
        return "OTP की समय-सीमा समाप्त हो गई है। कृपया नया OTP मांगें।";
      }
    }
  }
  if (
    lower.includes("maximum otp attempts") ||
    lower.includes("otp attempts exceeded") ||
    (lower.includes("otp") && lower.includes("attempt") && (lower.includes("exceeded") || lower.includes("limit")))
  ) {
    return activeT("errors.otpAttemptsExceeded");
  }
  if (
    (lower.includes("otp") && lower.includes("expired")) ||
    lower.includes("no active otp")
  ) {
    return activeT("errors.otpExpired");
  }
  if (
    lower.includes("before requesting another otp") ||
    lower.includes("before requesting a new otp") ||
    (waitMatch &&
      (lower.includes("wait") || lower.includes("otp") || lower.includes("too many")))
  ) {
    return activeT("errors.otpCooldownWait", { seconds: extractCooldownSeconds() });
  }
  if (lower.includes("invalid otp") || lower.includes("4 digits required") || lower.includes("otp format")) {
    const attemptMatch = trimmed.match(/(\d+)\s*attempt\(s\)\s*remaining/i);
    if (attemptMatch) {
      if (isEn) return trimmed;
      const rem = attemptMatch[1];
      if (currentLang.startsWith("te")) {
        return `చెల్లని OTP. ఇంకా ${rem} ప్రయత్నం(లు) మిగిలి ఉన్నాయి.`;
      }
      if (currentLang.startsWith("hi")) {
        return `अमान्य OTP। ${rem} प्रयास शेष हैं।`;
      }
    }
    if (isEn && lower.includes("request a new otp")) {
      return trimmed;
    }
    return activeT("errors.invalidOtp");
  }
  if (lower.includes("send otp") || lower.includes("failed to send otp")) {
    return activeT("errors.otpSendFailed");
  }
  if (lower.includes("resend otp") || lower.includes("failed to resend otp")) {
    return activeT("errors.otpResendFailed");
  }
  if (lower.includes("user not found") || lower.includes("user account not found")) {
    return activeT("errors.userNotFound");
  }
  if ((lower.includes("session") && lower.includes("expire")) || (lower.includes("token") && lower.includes("expire"))) {
    return activeT("errors.sessionExpired");
  }
  if (lower.includes("suspended") || lower.includes("deactivated")) {
    return activeT("errors.accountSuspended");
  }
  if (lower.includes("profile sync") || lower.includes("backend could not be reached")) {
    return activeT("errors.profileSyncWarningDesc");
  }
  if (lower.includes("please try again") || lower.includes("try again")) {
    return activeT("errors.pleaseTryAgain");
  }

  // If in English and we have an English message, return it
  if (isEn && trimmed) {
    return trimmed;
  }

  // For Telugu and Hindi: NEVER fallback to raw English!
  return activeT("errors.generalError");
}

export function getLocalizedErrorTitle(title: string, customT?: TranslationFn): string {
  const activeT = customT || i18n.t.bind(i18n);
  const currentLang = i18n.language || "en";
  if (currentLang === "en" || currentLang.startsWith("en")) {
    return title;
  }

  const lower = title.toLowerCase().trim();
  if (lower.includes("call failed")) return activeT("errors.callFailedTitle");
  if (lower.includes("unable to start chat") || lower.includes("couldn't open chat")) return activeT("errors.unableToStartChatTitle");
  if (lower.includes("couldn't send like")) return activeT("errors.couldntSendLikeTitle");
  if (lower.includes("couldn't remove like")) return activeT("errors.couldntRemoveLikeTitle");
  if (lower.includes("couldn't open match")) return activeT("errors.couldntOpenMatchTitle");
  if (lower.includes("permission denied")) return activeT("modals.permissionDenied");
  if (lower.includes("camera error")) return activeT("modals.cameraError");
  if (lower.includes("upload error")) return activeT("modals.uploadError");
  if (lower.includes("profile sync warning")) return activeT("errors.profileSyncWarningTitle");

  return activeT("errors.callFailedTitle");
}

export function formatDistanceBadgeLabel(distanceStr?: string): string {
  if (!distanceStr) return "";
  const currentLang = i18n.language || "en";
  if (currentLang.startsWith("te")) {
    return distanceStr.replace(/km/i, "కి.మీ");
  }
  if (currentLang.startsWith("hi")) {
    return distanceStr.replace(/km/i, "कि.मी");
  }
  return distanceStr;
}

export function formatTimeAgoLabel(timeAgoStr?: string, t?: TranslationFn): string {
  if (!timeAgoStr) return "";
  const trimmed = timeAgoStr.trim();
  const lower = trimmed.toLowerCase();

  const currentLang = i18n.language || "en";

  if (lower === "just now") {
    if (currentLang.startsWith("te")) return "ఇప్పుడే";
    if (currentLang.startsWith("hi")) return "अभी";
    return "Just now";
  }

  const minMatch = lower.match(/^(\d+)\s*(?:min|mins|minute|minutes)\s*ago$/);
  if (minMatch) {
    const count = minMatch[1];
    if (currentLang.startsWith("te")) return `${count} నిమిషాల క్రితం`;
    if (currentLang.startsWith("hi")) return `${count} मिनट पहले`;
    return `${count} min ago`;
  }

  const hrMatch = lower.match(/^(\d+)\s*(?:hr|hrs|hour|hours)\s*ago$/);
  if (hrMatch) {
    const count = hrMatch[1];
    if (currentLang.startsWith("te")) return `${count} గంటల క్రితం`;
    if (currentLang.startsWith("hi")) return `${count} घंटे पहले`;
    return `${count} hr ago`;
  }

  const dayMatch = lower.match(/^(\d+)\s*(?:day|days)\s*ago$/);
  if (dayMatch) {
    const count = dayMatch[1];
    if (currentLang.startsWith("te")) return `${count} రోజుల క్రితం`;
    if (currentLang.startsWith("hi")) return `${count} दिन पहले`;
    return `${count} days ago`;
  }

  return timeAgoStr;
}

export function formatInterestsListLabel(interestsStr?: string, t?: TranslationFn): string {
  if (!interestsStr) return "";
  return interestsStr
    .split(",")
    .map((item) => getInterestLabel(item.trim(), t))
    .join(", ");
}
