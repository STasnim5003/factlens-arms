import asyncio
import os

import edge_tts

VOICE = "bn-BD-NabanitaNeural"  # same voice as your Titumir video
RATE = "-5%"  # slightly slower, clearer news tone. Try "+5%" if the video is too long.
OUT_DIR = "public/voice"

# Spelling fixes for the VOICE only. The words on screen stay the same.
# Change the second word in a pair after you listen to word_test_arms.py clips.
FIXES = [
    ("আসেলসান-এর", "আসেলসানের"),
    ("সরকার-টু-সরকার", "সরকার টু সরকার"),
    ("ঊনত্রিশ", "উনত্রিশ"),
    ("তুরস্ক", "তুরষ্ক"),
    ("গভীরে", "গোভীরে"),
    ("কোন", "কোন্"),
]

# English names and numbers are written in Bangla words so the voice reads them well.
SCENES = [
    # Scene 1
    "গত কয়েক সপ্তাহে বাংলাদেশের প্রতিরক্ষা খাতে একাধিক চুক্তির খবর এসেছে। কোনটি সই হয়েছে? কোনটি এখনো শুধু আগ্রহপত্র? আর কোন তথ্য এখনো প্রকাশ করা হয়নি?",
    # Scene 2
    "সতেরো ডিসেম্বর নৌবাহিনী তুরস্কের আসেলসান-এর সঙ্গে যুদ্ধজাহাজ বিএনএস খালিদ বিন ওয়ালিদের সক্ষমতা উন্নয়নে সরকার-টু-সরকার চুক্তি করেছে। চব্বিশ ডিসেম্বর বিমানবাহিনী চীনের ক্যাটিক-এর সঙ্গে জে-টেন সি-ই যুদ্ধবিমান কেনার চুক্তি সই করেছে। আর ঊনত্রিশ ডিসেম্বর তুরস্কের টার্কিশ অ্যারোস্পেস ইন্ডাস্ট্রিজের সঙ্গে টি-একশো ঊনত্রিশ অ্যাটাক হেলিকপ্টার কেনার চুক্তি হয়েছে। গণমাধ্যম অনুযায়ী হেলিকপ্টার ছয়টি, সরবরাহ শুরু হবে দুই হাজার সাতাশ সালে।",
    # Scene 3
    "তবে সব তথ্য প্রকাশ হয়নি। জে-টেন সি-ই চুক্তির বিজ্ঞপ্তিতে সরকারি পক্ষ থেকে বিমানের সংখ্যা ও চূড়ান্ত মূল্য জানানো হয়নি। প্রধানমন্ত্রীর প্রতিরক্ষা উপদেষ্টা অনুষ্ঠানে বিশটির কথা বলেছেন বলে স্থানীয় গণমাধ্যম জানিয়েছে। আর গণমাধ্যমের বিশ্লেষণে সম্ভাব্য ব্যয় ধরা হয়েছে প্রায় দুই দশমিক তিন বিলিয়ন ডলার, অর্থাৎ প্রায় আটাশ হাজার তিনশো চৌদ্দ কোটি টাকা। এটি সরকারি ঘোষণা নয়। হেলিকপ্টার চুক্তির মূল্য এবং আসেলসান চুক্তির আর্থিক পরিমাণও প্রকাশ করা হয়নি।",
    # Scene 4
    "দুই হাজার পঁচিশ সালের নয় ডিসেম্বর ইতালির লিওনার্দো-র সঙ্গে ইউরোফাইটার টাইফুন নিয়ে একটি লেটার অফ ইনটেন্ট বা আগ্রহপত্র সই হয়েছিল। এটি চূড়ান্ত ক্রয়চুক্তি নয়, এবং বিমানের সংখ্যাও প্রকাশ করা হয়নি।",
    # Scene 5
    "দুই হাজার ছাব্বিশ-সাতাশ অর্থবছরের প্রস্তাবিত বাজেটে প্রতিরক্ষা মন্ত্রণালয়ের জন্য বরাদ্দ ধরা হয়েছে বিয়াল্লিশ হাজার চারশো সাতানব্বই কোটি টাকা। এর বেশিরভাগ অংশ পরিচালন ব্যয়, উন্নয়ন ব্যয় প্রায় এক হাজার ছয়শো এগারো কোটি টাকা। ফ্যাক্টলেন্স। তথ্যের গভীরে, সত্যের সন্ধানে।",
]


def fix_letters(text: str) -> str:
    """Send ড় ঢ় য় as ONE letter, then apply the voice-only spelling fixes."""
    text = (
        text.replace("\u09a1\u09bc", "\u09dc")
        .replace("\u09a2\u09bc", "\u09dd")
        .replace("\u09af\u09bc", "\u09df")
    )
    for old, new in FIXES:
        text = text.replace(old, new)
    # The voice reads "সাল" badly, so it hears "শাল". The words on screen stay the same.
    return text.replace("সাল", "শাল")


async def make_one(number: int, text: str):
    path = f"{OUT_DIR}/scene{number}.mp3"
    spoken = fix_letters(text)
    # (rate, replace hyphens with spaces?)
    tries = [(RATE, False), (RATE, False), ("+0%", True)]
    for attempt, (rate, no_hyphen) in enumerate(tries, start=1):
        voice_text = spoken.replace("-", " ") if no_hyphen else spoken
        try:
            await edge_tts.Communicate(voice_text, VOICE, rate=rate).save(path)
            if os.path.getsize(path) > 1000:
                print("saved", path)
                return
            print(f"scene {number}, try {attempt}: file is empty")
        except Exception as error:
            print(f"scene {number}, try {attempt} failed: {error}")
        await asyncio.sleep(2)
    raise SystemExit(f"Scene {number} failed 3 times. Tell Claude: scene {number}")


async def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    for number, text in enumerate(SCENES, start=1):
        await make_one(number, text)
    print("All 5 voice files are ready.")


asyncio.run(main())