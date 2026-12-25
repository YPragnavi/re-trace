"""Small deterministic bilingual lexicon. No model scores or translation service."""

import re, unicodedata

terms = {
    "identity check": ("kyc", "కేవైసీ", "కెవైసి", "కెవైసీ", "kevaisi"),
    "update": (
        "update",
        "నవీకరించండి",
        "అప్‌డేట్",
        "అప్డేట్",
        "naveekarinchandi",
        "apdet",
    ),
    "urgent": (
        "immediately",
        "urgent",
        "now",
        "ఇప్పుడే",
        "వెంటనే",
        "ippude",
        "ventane",
    ),
    "account": ("account", "ఖాతా", "ఖాతాను", "ఖాతా", "khaata", "khata"),
    "suspension": (
        "blocked",
        "suspended",
        "block",
        "నిలిపివేయబడుతుంది",
        "బ్లాక్",
        "block avutundi",
    ),
    "credential": (
        "otp",
        "password",
        "pin",
        "one time password",
        "ఓటీపీ",
        "పాస్వర్డ్",
        "పిన్",
        "otipi",
    ),
    "disclosure": (
        "share",
        "send",
        "enter",
        "provide",
        "చెప్పండి",
        "పంపండి",
        "నమోదు చేయండి",
        "pampandi",
        "cheppandi",
    ),
    "payment": ("payment", "pay", "చెల్లింపు", "చెల్లించండి", "chellimpu"),
    "meeting": ("meeting", "సమావేశం", "samavesam"),
    "travel": ("train", "ticket", "రైలు", "టికెట్", "railu"),
    "tomorrow": ("tomorrow", "రేపు", "repu"),
    "negation": (
        "do not",
        "never",
        "don't",
        "వద్దు",
        "పంపవద్దు",
        "చెప్పవద్దు",
        "ఇవ్వవద్దు",
        "pampavaddu",
    ),
}


def norm(s):
    s = unicodedata.normalize("NFKC", s).casefold()
    return " ".join(re.sub("[\u200b-\u200f\ufeff]", "", s).split())


# Transparent approximate Roman rendering. Matching is token based.
letters = dict(
    zip(
        "కఖగఘఙచఛజఝఞటఠడఢణతథదధనపఫబభమయరలవశషసహళ",
        "k kh g gh ng ch chh j jh ny t th d dh n t th d dh n p ph b bh m y r l v sh sh s h l".split(),
    )
)
vowels = dict(zip("అఆఇఈఉఊఎఏఐఒఓఔ", "a aa i ii u uu e ee ai o oo au".split()))
marks = dict(zip("ాిీుూెేైొోౌ", "aa i ii u uu e ee ai o oo au".split()))


def roman(s):
    result = ""
    for i, ch in enumerate(s):
        following = s[i + 1 : i + 2]
        if ch in letters:
            result += letters[ch] + (
                "" if following in marks or following == "్" else "a"
            )
        else:
            result += marks.get(ch, vowels.get(ch, {"్": "", "ం": "m"}.get(ch, ch)))
    return result


def concepts(text):
    original = norm(text)
    clean = re.sub(r"https?://\S+", " ", original)
    latin = roman(clean)
    matches = {}
    for tag, aliases in terms.items():
        for word in aliases:
            w = norm(word)
            for mode, source, token in [
                ("literal", clean, w),
                ("romanized", latin, roman(w)),
            ]:
                if re.search(
                    r"(?<![\w\u0c00-\u0c7f])"
                    + re.escape(token)
                    + r"(?![\w\u0c00-\u0c7f])",
                    source,
                ):
                    matches[tag] = dict(token=token, method=mode)
                    break
            if tag in matches:
                break
    return dict(normalized=original, romanized=roman(original), matches=matches)


def compare(a, b):
    x, y = (set(i["matches"]) for i in (a, b))
    common = x & y
    actionable = {"identity check", "update"} <= common or {
        "credential",
        "disclosure",
    } <= common
    if ("negation" in x) != ("negation" in y):
        relation = "Polarity differs • do not equate"
    elif actionable and x == y:
        relation = "Equivalent concepts within this lexicon"
    elif actionable:
        relation = "Related request • inspect differences"
    elif x and y and not common:
        relation = "No shared concepts"
    elif not x or not y:
        relation = "Outside lexicon"
    else:
        relation = "Overlap only"
    return dict(
        shared=sorted(common),
        leftOnly=sorted(x - y),
        rightOnly=sorted(y - x),
        intersection=len(common),
        union=len(x | y),
        relation=relation,
    )
