const I18n = (() => {
  const en = {
    "menu.playFriends": "Play with Friends",
    "menu.computer": "Computer Mode",
    "menu.more": "More Games",
    "menu.settings": "Settings",
    "menu.profile": "Player Profile",
    "menu.playNow": "PLAY NOW",
    "menu.resume": "Resume saved match",
    "settings.title": "Game settings",
    "settings.done": "Done",
    "settings.sound": "Sound effects",
    "settings.music": "Background music",
    "settings.graphics": "Graphics quality",
    "settings.speed": "Move animation",
    "settings.theme": "Appearance",
    "settings.language": "Language",
    "settings.difficulty": "Default AI difficulty",
    "settings.reset": "Reset progress",
    "profile.title": "My profile",
    "profile.name": "Name",
    "daily.claim": "Claim reward",
    "toast.preferences": "Preferences saved",
    "toast.achievement": "Achievement unlocked"
  };
  const hi = {
    "menu.playFriends": "दोस्तों के साथ खेलें",
    "menu.computer": "कंप्यूटर मोड",
    "menu.more": "और गेम",
    "menu.settings": "सेटिंग्स",
    "menu.profile": "खिलाड़ी प्रोफ़ाइल",
    "menu.playNow": "अभी खेलें",
    "menu.resume": "सेव किया गया मैच जारी रखें",
    "settings.title": "गेम सेटिंग्स",
    "settings.done": "पूर्ण",
    "settings.sound": "ध्वनि प्रभाव",
    "settings.music": "पृष्ठभूमि संगीत",
    "settings.graphics": "ग्राफ़िक्स गुणवत्ता",
    "settings.speed": "गति एनिमेशन",
    "settings.theme": "दिखावट",
    "settings.language": "भाषा",
    "settings.difficulty": "डिफ़ॉल्ट कंप्यूटर स्तर",
    "settings.reset": "प्रगति रीसेट करें",
    "profile.title": "मेरी प्रोफ़ाइल",
    "profile.name": "नाम",
    "daily.claim": "इनाम लें",
    "toast.preferences": "वरीयताएँ सेव हो गईं",
    "toast.achievement": "उपलब्धि खुल गई"
  };
  let lang = "en";
  function setLanguage(next) { lang = next === "hi" ? "hi" : "en"; render(); }
  function t(key) {
    const dictionary = lang === "hi" ? hi : en;
    return dictionary[key] || en[key] || key;
  }
  function render() {
    document.querySelectorAll("[data-i18n]").forEach(element => {
      const key = element.dataset.i18n;
      element.textContent = t(key);
    });
  }
  Settings.subscribe(settings => {
    lang = settings.language === "hi" ? "hi" : "en";
    render();
  });
  return Object.freeze({ t, setLanguage, render });
})();

if (typeof module !== "undefined" && module.exports) module.exports = I18n;
