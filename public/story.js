// story.js – Rymdäventyret, the built-in adventure. A story is scenes; a scene has a title, a text, a picture
// (bilder/<pic>.svg), and choices. A choice goes to a scene (`to`); with `dice` it is a roll of a twenty-sided
// die: `dice` or more goes to `to`, less goes to `fail`. `ok` and `no` are the narrator's line for each outcome
// (what the AI narrator retells; shown as they are when the AI is off or away). `needs` names an item the
// player must have; `gives` lists the items a scene hands over. A scene with `end` is an ending.
// The same shape (without items and narrator lines) is what the editor makes – app.js reads both.
window.RYMD = {
  title: 'Rymdäventyret',
  start: 'start',
  items: {
    kort: { name: 'Rött nyckelkort', emoji: '🔑' },
    ficklampa: { name: 'Ficklampa', emoji: '🔦' },
    verktyg: { name: 'Verktygslåda', emoji: '🧰' },
    drakt: { name: 'Rymddräkt', emoji: '🧑‍🚀' },
  },
  scenes: {
    start: {
      title: 'Du vaknar', pic: 'kammare',
      text: 'Locket till sovkapseln glider upp med ett mjukt pys. Du är ombord på stjärnskeppet Lyra, på väg hem till jorden. Resten av besättningen sover fortfarande. En gul lampa blinkar, och en röst säger: ”Kursen har ändrats. Motorn har stannat.”',
      choices: [
        { text: 'Kliv ur kapseln och gå ut i korridoren', to: 'korridor' },
        { text: 'Försök väcka kaptenen', dice: 12, to: 'kapten', fail: 'korridor',
          ok: 'Kaptenen blinkar och vaknar till lite grann.', no: 'Kaptenen snarkar bara och vänder sig om. Du får klara det här själv.' },
      ],
    },
    kapten: {
      title: 'Kaptenen mumlar', pic: 'kammare', gives: ['kort'],
      text: 'Kapten Nour öppnar ena ögat. ”Motorn … kabeln … ta mitt kort”, mumlar hon och somnar om. I din hand ligger ett rött nyckelkort.',
      choices: [{ text: 'Gå ut i korridoren', to: 'korridor' }],
    },
    korridor: {
      title: 'Korridoren', pic: 'korridor',
      text: 'Lådor har ramlat ner överallt. Genom de runda fönstren står stjärnorna stilla. En liten blå robot surrar fram – det är Pling, skeppets hjälprobot. ”Äntligen någon vaken!” piper Pling. ”En komet sprutade damm på oss, och nu har motorn stannat.”',
      choices: [
        { text: 'Gå till verkstaden och hämta verktyg', to: 'verkstad' },
        { text: 'Skynda direkt till motorrummet', to: 'motor' },
        { text: 'Ät frukost i köket först', to: 'kok' },
      ],
    },
    kok: {
      title: 'Köket', pic: 'kok', gives: ['ficklampa'],
      text: 'I köket svävar brödsmulor i luften, för tyngdkraften är svag när motorn står still. Du äter en skål gröt med en sked som nästan flyger iväg. Under bordet ligger en ficklampa.',
      choices: [
        { text: 'Gå till verkstaden', to: 'verkstad' },
        { text: 'Gå till motorrummet', to: 'motor' },
      ],
    },
    verkstad: {
      title: 'Den låsta dörren', pic: 'verkstad',
      text: 'Verkstadsdörren är låst. På en skylt står det: ”Bara med nyckelkort.” Bredvid dörren sitter en panel med tio knappar.',
      choices: [
        { text: 'Öppna med det röda nyckelkortet', needs: 'kort', to: 'verkstad_inne' },
        { text: 'Gissa koden', dice: 14, to: 'verkstad_inne', fail: 'motor',
          ok: 'Panelen blinkar grönt och dörren glider upp.', no: 'Fel kod. Dörren säger ”nej tack”, och Pling tycker att ni går till motorrummet i stället.' },
        { text: 'Gå till motorrummet i stället', to: 'motor' },
      ],
    },
    verkstad_inne: {
      title: 'Verkstaden', pic: 'verkstad', gives: ['verktyg', 'drakt'],
      text: 'Här inne hänger en rymddräkt med orange rand, och på bänken står en röd verktygslåda. Du tar med dig båda. ”Nu är vi redo”, piper Pling.',
      choices: [{ text: 'Gå till motorrummet', to: 'motor' }],
    },
    motor: {
      title: 'Motorrummet', pic: 'motor',
      text: 'Den stora motorn är tyst. Bakom den, där det är mörkt, hänger en tjock kabel som har lossnat. ”Den ska sitta i det runda hålet”, säger Pling, ”men jag når inte.”',
      choices: [
        { text: 'Laga kabeln med verktygslådan', needs: 'verktyg', to: 'motor_lagad' },
        { text: 'Lys med ficklampan och sätt i kabeln', needs: 'ficklampa', to: 'motor_lagad' },
        { text: 'Sätt i kabeln i mörkret', dice: 13, to: 'motor_lagad', fail: 'motor_fel',
          ok: 'Du känner dig fram och hittar hålet.', no: 'Kabeln glider ur handen i mörkret.' },
      ],
    },
    motor_fel: {
      title: 'Damm överallt', pic: 'motor',
      text: 'Ett moln av damm yr upp. Pling låter som om den hostar, fast robotar inte kan hosta. ”Dammet kommer utifrån”, säger Pling. ”Något sitter fast på skeppets utsida.”',
      choices: [
        { text: 'Ta på rymddräkten och gå ut', needs: 'drakt', to: 'ute' },
        { text: 'Försök med kabeln en gång till', dice: 10, to: 'motor_lagad', fail: 'vaxthus',
          ok: 'Den här gången sitter kabeln där den ska.', no: 'Det går inte nu heller. Ni tar en paus i växthuset.' },
      ],
    },
    vaxthus: {
      title: 'Växthuset', pic: 'vaxthus',
      text: 'I växthuset är det varmt och grönt. Tomaterna har blivit stora och röda. Mellan två plantor hänger en hängmatta. ”En paus gör hjärnan klokare”, säger Pling.',
      choices: [
        { text: 'Ät en tomat och gå tillbaka till motorrummet', to: 'motor' },
        { text: 'Lägg dig i hängmattan och vila', to: 'slut_somn' },
      ],
    },
    ute: {
      title: 'Utanför skeppet', pic: 'ute',
      text: 'Du kliver ut genom luftslussen, fast i en säkerhetslina. Det är alldeles tyst. På skeppets sida sitter en stor isbit från kometen och täcker motorns luftintag.',
      choices: [
        { text: 'Knacka loss isbiten', dice: 9, to: 'ute_klar', fail: 'ute_igen',
          ok: 'Isbiten spricker och lossnar.', no: 'Isbiten sitter kvar.' },
        { text: 'Be Pling hjälpa till', to: 'ute_klar' },
      ],
    },
    ute_igen: {
      title: 'Den envisa isbiten', pic: 'ute',
      text: 'Isbiten sitter fast. Du andas lugnt – linan håller dig säkert vid skeppet. Pling svävar ut genom slussen med en liten värmelampa.',
      choices: [{ text: 'Värm isbiten tillsammans med Pling', to: 'ute_klar' }],
    },
    ute_klar: {
      title: 'Fritt fram', pic: 'ute',
      text: 'Isbiten släpper och svävar iväg och glittrar. Motorn kan få luft igen. Härifrån ser du hela skeppet, och stjärnor åt alla håll.',
      choices: [
        { text: 'Gå in och starta motorn', to: 'motor_lagad' },
        { text: 'Stanna ute en stund och titta', to: 'slut_stjarnor' },
      ],
    },
    motor_lagad: {
      title: 'Motorn går!', pic: 'motor',
      text: 'Klick! Motorn hostar till och börjar brumma. Lamporna blir vita igen och brödsmulorna i köket landar på golvet. ”Bra jobbat!” piper Pling och snurrar ett varv.',
      choices: [{ text: 'Gå till bryggan och styr skeppet', to: 'brygga' }],
    },
    brygga: {
      title: 'Bryggan', pic: 'brygga',
      text: 'Genom det stora fönstret ser du jorden långt borta, som en liten blå prick. Nära skeppet glittrar kometen, och till vänster lyser en lila planet som inte finns på någon karta.',
      choices: [
        { text: 'Styr hem mot jorden', to: 'slut_jorden' },
        { text: 'Flyg nära kometen och undersök den', dice: 11, to: 'slut_komet', fail: 'brygga_skak',
          ok: 'Du styr lugnt och säkert in bredvid kometen.', no: 'Skeppet kommer för nära kometens svans.' },
        { text: 'Landa på den lila planeten', to: 'planet' },
      ],
    },
    brygga_skak: {
      title: 'Det skakar', pic: 'komet',
      text: 'Skeppet skakar när ni kommer in i kometens svans. Pling tar tag i ratten och styr ut er igen. ”Puh”, säger Pling. ”Den var starkare än den såg ut.”',
      choices: [
        { text: 'Styr hem mot jorden', to: 'slut_jorden' },
        { text: 'Landa på den lila planeten', to: 'planet' },
      ],
    },
    planet: {
      title: 'Den lila planeten', pic: 'planet',
      text: 'Ni landar mjukt i lila gräs. Tre runda gröna varelser med tre ögon var kommer gungande fram. De vinkar – med alla armarna på en gång.',
      choices: [
        { text: 'Vinka tillbaka', to: 'slut_planet' },
        { text: 'Låt Pling dansa för dem', dice: 6, to: 'slut_planet', fail: 'slut_planet',
          ok: 'Pling snurrar och blinkar, och varelserna skrattar så att de studsar.', no: 'Pling snurrar för fort och ramlar i gräset, och varelserna skrattar ändå.' },
      ],
    },
    slut_jorden: {
      title: 'Hemma igen', pic: 'jorden', end: true,
      text: 'Motorn brummar och skeppet vänder hemåt. Besättningen vaknar en efter en, och kaptenen blir förvånad när du berättar vad som har hänt. Tre veckor senare landar Lyra på jorden. Pling får en medalj – den sitter på antennen.',
    },
    slut_komet: {
      title: 'Kometforskaren', pic: 'komet', end: true,
      text: 'Ni flyger tätt intill kometen. Den är gjord av is och damm som glittrar i solljuset. Du mäter allt du kan och tar hundra bilder. När ni kommer hem blir din kometrapport den första någonsin från så nära håll.',
    },
    slut_planet: {
      title: 'Nya vänner', pic: 'planet', end: true,
      text: 'Varelserna kallar sig moffar. De visar er sjöar med varmt vatten och träd som sjunger när det blåser. Besättningen vaknar och bestämmer sig: en vecka här, sedan hem. Du blir den första människan som kan vinka på moffiska.',
    },
    slut_stjarnor: {
      title: 'Stjärnfallet', pic: 'stjarnor', end: true,
      text: 'Du sätter dig på skeppets tak och ser ett stjärnfall dra förbi. Ingen människa har sett det härifrån förut. När du går in har Pling startat motorn, och skeppet har vänt hemåt. Det här ska du berätta för alla.',
    },
    slut_somn: {
      title: 'En välförtjänt paus', pic: 'vaxthus', end: true,
      text: 'Du somnar bland tomatplantorna. När du vaknar står kaptenen bredvid dig. ”Pling lagade motorn medan du sov”, säger hon och ler. ”Vi är nästan hemma.” Ibland är en paus det klokaste man kan göra.',
    },
  },
};

// The pictures a scene can have – also the ones a child picks from in the editor.
window.BILDER = {
  kammare: 'Sovkapslar', korridor: 'Korridor med robot', kok: 'Kök', verkstad: 'Verkstad', motor: 'Motorrum',
  vaxthus: 'Växthus', ute: 'Utanför skeppet', brygga: 'Bryggan', komet: 'Komet', planet: 'Lila planet',
  jorden: 'Jorden', stjarnor: 'Stjärnfall',
};
