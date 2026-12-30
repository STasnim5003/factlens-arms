/// <reference lib="dom" />
import {
  AbsoluteFill,
  Audio,
  CalculateMetadataFunction,
  Composition,
  Easing,
  Img,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { loadFont } from "@remotion/google-fonts/NotoSansBengali";

const { fontFamily } = loadFont("normal", {
  weights: ["400", "700"],
  subsets: ["bengali", "latin"],
});

const FPS = 30;
const W = 1080; // vertical Short
const H = 1920;
const PAD = 0.4; // extra seconds at the end of each scene so the voice is never cut

const GOLD = "#F2B84B";
const GREEN = "#3DDC97";
const AMBER = "#FFB020";
const BLUE = "#5AA9FF";

type Props = { durations: number[] };
type Status = "all" | "signed" | "loi" | "hidden" | "none";
type Kind = "normal" | "redact" | "budget";
type Beat = {
  from: number; // when this photo appears (0 to 1 = share of the scene)
  photo: string;
  date?: string;
  title: string;
  note?: string;
};
type SceneData = {
  audio: string;
  text: string; // caption shown on screen (same words as the script)
  status: Status;
  kind: Kind;
  boxH: number; // height of the photo window
  beats: Beat[];
  source: string;
};

const CHIPS = [
  { key: "signed", label: "সই হয়েছে", color: GREEN },
  { key: "loi", label: "শুধু আগ্রহপত্র", color: BLUE },
  { key: "hidden", label: "প্রকাশ হয়নি", color: AMBER },
] as const;

const accentOf = (status: Status) =>
  CHIPS.find((c) => c.key === status)?.color ?? GOLD;

const REDACTIONS = [
  "J-10CE: সংখ্যা ও চূড়ান্ত মূল্য",
  "T129 হেলিকপ্টার: মূল্য",
  "ASELSAN: আর্থিক পরিমাণ ও বিবরণ",
];

const SCENES: SceneData[] = [
  {
    audio: "scene1.mp3",
    text: "গত কয়েক সপ্তাহে বাংলাদেশের প্রতিরক্ষা খাতে একাধিক চুক্তির খবর এসেছে। কোনটি সই হয়েছে? কোনটি এখনো শুধু আগ্রহপত্র? আর কোন তথ্য এখনো প্রকাশ করা হয়নি?",
    status: "all",
    kind: "normal",
    boxH: 740,
    beats: [
      {
        from: 0,
        photo: "baf-mig29.jpg",
        title: "সই হলো? নাকি শুধু আলোচনা?",
        note: "বাংলাদেশের সাম্প্রতিক প্রতিরক্ষা কেনাকাটা",
      },
    ],
    source: "FactLens | ফাইল ছবি",
  },
  {
    audio: "scene2.mp3",
    text: "১৭ ডিসেম্বর নৌবাহিনী তুরস্কের ASELSAN-এর সঙ্গে যুদ্ধজাহাজ বিএনএস খালিদ বিন ওয়ালিদের সক্ষমতা উন্নয়নে সরকার-টু-সরকার চুক্তি করেছে। ২৪ ডিসেম্বর বিমানবাহিনী চীনের CATIC-এর সঙ্গে J-10CE যুদ্ধবিমান কেনার চুক্তি সই করেছে। আর ২৯ ডিসেম্বর তুরস্কের Turkish Aerospace Industries-এর সঙ্গে T129 অ্যাটাক হেলিকপ্টার কেনার চুক্তি হয়েছে। গণমাধ্যম অনুযায়ী হেলিকপ্টার ছয়টি, সরবরাহ শুরু হবে ২০২৭ সালে।",
    status: "signed",
    kind: "normal",
    boxH: 740,
    beats: [
      {
        from: 0,
        photo: "navy-f25.jpg",
        date: "১৭ ডিসেম্বর",
        title: "ASELSAN (তুরস্ক)",
        note: "নৌবাহিনী: BNS Khalid Bin Walid আপগ্রেড",
      },
      {
        from: 0.3,
        photo: "j10ce-zhuhai.jpg",
        date: "২৪ ডিসেম্বর",
        title: "CATIC (চীন)",
        note: "বিমানবাহিনী: J-10CE যুদ্ধবিমান",
      },
      {
        from: 0.54,
        photo: "t129-airshow.jpg",
        date: "২৯ ডিসেম্বর",
        title: "Turkish Aerospace (তুরস্ক)",
        note: "T129 ATAK হেলিকপ্টার (গণমাধ্যম: ৬টি, সরবরাহ ২০২৭)",
      },
    ],
    source: "সূত্র: ISPR বিজ্ঞপ্তি ও গণমাধ্যম | ফাইল ছবি",
  },
  {
    audio: "scene3.mp3",
    text: "তবে সব তথ্য প্রকাশ হয়নি। J-10CE চুক্তির বিজ্ঞপ্তিতে সরকারি পক্ষ থেকে বিমানের সংখ্যা ও চূড়ান্ত মূল্য জানানো হয়নি। প্রধানমন্ত্রীর প্রতিরক্ষা উপদেষ্টা অনুষ্ঠানে ২০টির কথা বলেছেন বলে স্থানীয় গণমাধ্যম জানিয়েছে। আর গণমাধ্যমের বিশ্লেষণে সম্ভাব্য ব্যয় ধরা হয়েছে প্রায় ২ দশমিক ৩ বিলিয়ন ডলার, অর্থাৎ প্রায় ২৮ হাজার ৩১৪ কোটি টাকা। এটি সরকারি ঘোষণা নয়। হেলিকপ্টার চুক্তির মূল্য এবং ASELSAN চুক্তির আর্থিক পরিমাণও প্রকাশ করা হয়নি।",
    status: "hidden",
    kind: "redact",
    boxH: 600,
    beats: [
      {
        from: 0,
        photo: "j10-airshow.jpg",
        title: "সরকারি ঘোষণায় যা নেই",
        note: "গণমাধ্যমের অনুমান (J-10CE): প্রায় ২.৩ বিলিয়ন ডলার, সরকারি নয়",
      },
    ],
    source: "সূত্র: ISPR; ব্যয়ের অনুমান: গণমাধ্যম | ফাইল ছবি",
  },
  {
    audio: "scene4.mp3",
    text: "২০২৫ সালের ৯ ডিসেম্বর ইতালির Leonardo-র সঙ্গে ইউরোফাইটার টাইফুন নিয়ে একটি Letter of Intent বা আগ্রহপত্র সই হয়েছিল। এটি চূড়ান্ত ক্রয়চুক্তি নয়, এবং বিমানের সংখ্যাও প্রকাশ করা হয়নি।",
    status: "loi",
    kind: "normal",
    boxH: 740,
    beats: [
      {
        from: 0,
        photo: "eurofighter.jpg",
        date: "৯ ডিসেম্বর ২০২৫",
        title: "Eurofighter Typhoon (ইতালি)",
        note: "Letter of Intent বা আগ্রহপত্র। বিমানের সংখ্যা প্রকাশ হয়নি।",
      },
    ],
    source: "সূত্র: বিমানবাহিনী / ISPR | ফাইল ছবি",
  },
  {
    audio: "scene5.mp3",
    text: "২০২৬-২৭ অর্থবছরের প্রস্তাবিত বাজেটে প্রতিরক্ষা মন্ত্রণালয়ের জন্য বরাদ্দ ধরা হয়েছে ৪২ হাজার ৪৯৭ কোটি টাকা। এর বড় অংশ পরিচালন ব্যয়, উন্নয়ন ব্যয় প্রায় ১ হাজার ৬১১ কোটি টাকা। FactLens। তথ্যের গভীরে, সত্যের সন্ধানে।",
    status: "none",
    kind: "budget",
    boxH: 640,
    beats: [
      {
        from: 0,
        photo: "navy-jetty.jpg",
        title: "প্রতিরক্ষা বরাদ্দ ২০২৬-২৭ (প্রস্তাবিত)",
        note: "পরিচালন ব্যয়: বরাদ্দের বড় অংশ • উন্নয়ন ব্যয়: প্রায় ১,৬১১ কোটি টাকা",
      },
    ],
    source: "সূত্র: প্রস্তাবিত বাজেট নথি (জুন ২০২৬) | ফাইল ছবি",
  },
];

const DEFAULT_DURATIONS = [9, 28, 26, 16, 15];

const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

const toFrames = (seconds: number) => Math.ceil((seconds + PAD) * FPS);
const fade = (frame: number, start: number, len = 14) =>
  interpolate(frame, [start, start + len], [0, 1], clamp);

const bn = (s: string) => s.replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]);
const withComma = (n: number) => {
  const r = Math.round(n);
  return r >= 1000
    ? `${Math.floor(r / 1000)},${String(r % 1000).padStart(3, "0")}`
    : String(r);
};

const getAudioSeconds = (src: string) =>
  new Promise<number>((resolve, reject) => {
    const audio = document.createElement("audio");
    audio.preload = "metadata";
    audio.onloadedmetadata = () => resolve(audio.duration);
    audio.onerror = () => reject(new Error(`Cannot read audio: ${src}`));
    audio.src = src;
  });

const calculateMetadata: CalculateMetadataFunction<Props> = async () => {
  const durations = await Promise.all(
    SCENES.map((scene) => getAudioSeconds(staticFile(`voice/${scene.audio}`))),
  );
  const total = durations.reduce((sum, d) => sum + toFrames(d), 0);
  return { durationInFrames: total, props: { durations } };
};

// ---------- Always-on top bar: brand + status tracker ----------

const Overlay: React.FC<{ starts: number[] }> = ({ starts }) => {
  const frame = useCurrentFrame();
  let idx = 0;
  for (let i = 0; i < starts.length; i++) {
    if (frame >= starts[i]) {
      idx = i;
    }
  }
  const local = frame - starts[idx];
  const status = SCENES[idx].status;

  const lit = (k: number, key: string) =>
    status === "all"
      ? fade(local, 10 + k * 14, 10)
      : status === key
        ? fade(local, 0, 10)
        : 0;

  return (
    <>
      <div
        style={{
          position: "absolute",
          left: 50,
          right: 50,
          top: 100,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
        }}
      >
        <div
          style={{
            color: GOLD,
            fontSize: 42,
            fontWeight: 700,
            letterSpacing: 5,
          }}
        >
          FACTLENS
        </div>
        <div style={{ color: "rgba(255,255,255,0.65)", fontSize: 27 }}>
          সংবাদ বিশ্লেষণ
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          left: 50,
          top: 180,
          display: "flex",
          gap: 14,
        }}
      >
        {CHIPS.map((c, k) => {
          const on = lit(k, c.key);
          return (
            <div
              key={c.key}
              style={{
                position: "relative",
                padding: "8px 24px",
                borderRadius: 30,
                overflow: "hidden",
                border: `2px solid ${on > 0.05 ? c.color : "rgba(255,255,255,0.25)"}`,
                color: on > 0.5 ? "#0b1426" : "rgba(255,255,255,0.5)",
                fontSize: 28,
                fontWeight: 700,
              }}
            >
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  backgroundColor: c.color,
                  opacity: on,
                }}
              />
              <span style={{ position: "relative" }}>{c.label}</span>
            </div>
          );
        })}
      </div>
    </>
  );
};

// ---------- Photo window: the whole photo, always clear ----------

const PhotoBox: React.FC<{
  file: string;
  boxH: number;
  zoom: number;
  show: number;
}> = ({ file, boxH, zoom, show }) => {
  const src = staticFile(`images/${file}`);
  return (
    <div
      style={{
        position: "absolute",
        left: 50,
        top: 300,
        width: 980,
        height: boxH,
        borderRadius: 16,
        overflow: "hidden",
        opacity: show,
        backgroundColor: "#0b1426",
        border: "2px solid rgba(255,255,255,0.16)",
        boxShadow: "0 24px 70px rgba(0,0,0,0.6)",
      }}
    >
      <div
        style={{ position: "absolute", inset: 0, transform: `scale(${zoom})` }}
      >
        {/* blurred copy fills the empty space */}
        <Img
          src={src}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            filter: "blur(26px) brightness(0.55) saturate(1.2)",
            transform: "scale(1.15)",
          }}
        />
        {/* the real photo, shown whole */}
        <Img
          src={src}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "contain",
            filter: "contrast(1.05) saturate(1.05)",
          }}
        />
      </div>
      {/* soft colour grade */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(180deg, rgba(10,40,80,0.12) 0%, rgba(0,0,0,0) 40%, rgba(0,0,0,0.28) 100%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 20,
          bottom: 18,
          padding: "6px 18px",
          borderRadius: 20,
          backgroundColor: "rgba(0,0,0,0.55)",
          color: "rgba(255,255,255,0.85)",
          fontSize: 24,
        }}
      >
        ফাইল ছবি
      </div>
    </div>
  );
};

// ---------- Text below the photo ----------

const LowerThird: React.FC<{
  beat: Beat;
  color: string;
  top: number;
  show: number;
}> = ({ beat, color, top, show }) => (
  <div
    style={{
      position: "absolute",
      left: 50,
      right: 50,
      top,
      display: "flex",
      gap: 22,
      opacity: show,
      transform: `translateY(${(1 - show) * 20}px)`,
    }}
  >
    <div style={{ width: 8, borderRadius: 4, backgroundColor: color }} />
    <div>
      {beat.date ? (
        <div style={{ color: GOLD, fontSize: 32, fontWeight: 700 }}>
          {beat.date}
        </div>
      ) : null}
      <div
        style={{
          color: "white",
          fontSize: 54,
          fontWeight: 700,
          lineHeight: 1.25,
        }}
      >
        {beat.title}
      </div>
      {beat.note ? (
        <div
          style={{
            color: "rgba(255,255,255,0.8)",
            fontSize: 32,
            lineHeight: 1.4,
            marginTop: 4,
          }}
        >
          {beat.note}
        </div>
      ) : null}
    </div>
  </div>
);

const Redactions: React.FC<{
  top: number;
  beat: Beat;
  frame: number;
}> = ({ top, beat, frame }) => (
  <div style={{ position: "absolute", left: 50, right: 50, top }}>
    <div style={{ display: "flex", gap: 22, opacity: fade(frame, 4, 10) }}>
      <div style={{ width: 8, borderRadius: 4, backgroundColor: AMBER }} />
      <div>
        <div
          style={{
            color: "white",
            fontSize: 50,
            fontWeight: 700,
            lineHeight: 1.25,
          }}
        >
          {beat.title}
        </div>
        {beat.note ? (
          <div
            style={{
              color: "rgba(255,255,255,0.8)",
              fontSize: 30,
              lineHeight: 1.4,
            }}
          >
            {beat.note}
          </div>
        ) : null}
      </div>
    </div>
    <div style={{ marginTop: 22 }}>
      {REDACTIONS.map((label, k) => {
        const show = fade(frame, 14 + k * 12, 10);
        return (
          <div
            key={label}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 20,
              marginBottom: 12,
              opacity: show,
              transform: `translateX(${(1 - show) * -40}px)`,
            }}
          >
            <div
              style={{
                flex: 1,
                color: "white",
                fontSize: 34,
                fontWeight: 700,
                lineHeight: 1.25,
              }}
            >
              {label}
            </div>
            <div
              style={{
                width: 270,
                textAlign: "center",
                padding: "10px 0",
                borderRadius: 8,
                border: `2px solid ${AMBER}`,
                color: AMBER,
                fontSize: 28,
                fontWeight: 700,
                background:
                  "repeating-linear-gradient(135deg,#070a12 0px,#070a12 10px,#141b2e 10px,#141b2e 20px)",
              }}
            >
              প্রকাশ হয়নি
            </div>
          </div>
        );
      })}
    </div>
  </div>
);

const Budget: React.FC<{ top: number; beat: Beat; frame: number }> = ({
  top,
  beat,
  frame,
}) => {
  const show = fade(frame, 4, 10);
  const value = interpolate(frame, [12, 70], [0, 42497], {
    ...clamp,
    easing: Easing.out(Easing.cubic),
  });
  return (
    <div
      style={{
        position: "absolute",
        left: 50,
        right: 50,
        top,
        display: "flex",
        gap: 22,
        opacity: show,
      }}
    >
      <div style={{ width: 8, borderRadius: 4, backgroundColor: GOLD }} />
      <div>
        <div
          style={{
            color: "white",
            fontSize: 48,
            fontWeight: 700,
            lineHeight: 1.25,
          }}
        >
          {beat.title}
        </div>
        <div
          style={{
            color: GOLD,
            fontSize: 104,
            fontWeight: 700,
            lineHeight: 1.2,
          }}
        >
          {bn(withComma(value))}
          <span style={{ fontSize: 46, color: "white" }}> কোটি টাকা</span>
        </div>
        {beat.note ? (
          <div
            style={{
              color: "rgba(255,255,255,0.8)",
              fontSize: 30,
              lineHeight: 1.4,
            }}
          >
            {beat.note}
          </div>
        ) : null}
      </div>
    </div>
  );
};

// ---------- One scene ----------

const SceneView: React.FC<{ scene: SceneData; frames: number }> = ({
  scene,
  frames,
}) => {
  const frame = useCurrentFrame();
  const enter = fade(frame, 0, 6);
  const color = accentOf(scene.status);
  const n = scene.beats.length;
  const starts = scene.beats.map((b) => Math.round(b.from * frames));
  const zoom = interpolate(frame, [0, frames], [1, 1.03], clamp);
  const ltTop = 300 + scene.boxH + 36;

  return (
    <AbsoluteFill style={{ opacity: enter }}>
      {scene.beats.map((b, i) => (
        <PhotoBox
          key={b.photo}
          file={b.photo}
          boxH={scene.boxH}
          zoom={zoom}
          show={i === 0 ? 1 : fade(frame, starts[i], 10)}
        />
      ))}

      {scene.kind === "redact" ? (
        <Redactions top={ltTop} beat={scene.beats[0]} frame={frame} />
      ) : scene.kind === "budget" ? (
        <Budget top={ltTop} beat={scene.beats[0]} frame={frame} />
      ) : (
        scene.beats.map((b, i) => {
          const inn = fade(frame, starts[i] + 4, 10);
          const out = i < n - 1 ? 1 - fade(frame, starts[i + 1] - 4, 6) : 1;
          return (
            <LowerThird
              key={b.title}
              beat={b}
              color={color}
              top={ltTop}
              show={inn * out}
            />
          );
        })
      )}

      <div
        style={{
          position: "absolute",
          left: 50,
          right: 50,
          top: 1560,
          color: "rgba(255,255,255,0.55)",
          fontSize: 26,
        }}
      >
        {scene.source}
      </div>
    </AbsoluteFill>
  );
};

// ---------- Captions ----------

const makeChunks = (text: string) => {
  const words = text.split(/\s+/).filter(Boolean);
  const chunks: string[] = [];
  let current = "";
  for (const word of words) {
    if (current && (current + " " + word).length > 34) {
      chunks.push(current);
      current = word;
    } else {
      current = current ? current + " " + word : word;
    }
  }
  if (current) {
    chunks.push(current);
  }
  return chunks;
};

const Captions: React.FC<{ text: string; frames: number }> = ({
  text,
  frames,
}) => {
  const frame = useCurrentFrame();
  const chunks = makeChunks(text);
  const total = chunks.reduce((sum, c) => sum + c.length, 0);
  let acc = 0;
  let active = chunks.length - 1;
  let local = 100000;
  let span = 100000;
  for (let i = 0; i < chunks.length; i++) {
    const start = (acc / total) * frames;
    const end = ((acc + chunks[i].length) / total) * frames;
    if (frame < end) {
      active = i;
      local = frame - start;
      span = end - start;
      break;
    }
    acc += chunks[i].length;
  }
  const s = Math.max(span, 14);
  const opacity = interpolate(local, [0, 5, s - 5, s], [0, 1, 1, 0.9], clamp);
  return (
    <div
      style={{
        position: "absolute",
        left: 50,
        right: 50,
        top: 1390,
        height: 160,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          opacity,
          color: "white",
          fontSize: 42,
          fontWeight: 700,
          lineHeight: 1.4,
          padding: "10px 26px",
          borderRadius: 14,
          textAlign: "center",
          backgroundColor: "rgba(0,0,0,0.45)",
          textShadow: "0 3px 14px rgba(0,0,0,0.9)",
        }}
      >
        {chunks[active]}
      </div>
    </div>
  );
};

// ---------- The whole video ----------

export const MyComposition = () => {
  return (
    <Composition
      id="MyComp"
      component={MyComponent}
      durationInFrames={DEFAULT_DURATIONS.reduce(
        (sum, d) => sum + toFrames(d),
        0,
      )}
      fps={FPS}
      width={W}
      height={H}
      defaultProps={{ durations: DEFAULT_DURATIONS }}
      calculateMetadata={calculateMetadata}
    />
  );
};

export const MyComponent: React.FC<Props> = ({ durations }) => {
  const frames = durations.map(toFrames);
  const starts = frames.map((_, i) =>
    frames.slice(0, i).reduce((sum, f) => sum + f, 0),
  );
  return (
    <AbsoluteFill
      style={{
        fontFamily,
        background:
          "radial-gradient(circle at 50% 15%, #1b2c52 0%, #0b1426 70%)",
      }}
    >
      <Overlay starts={starts} />
      {SCENES.map((scene, index) => (
        <Sequence
          key={scene.audio}
          from={starts[index]}
          durationInFrames={frames[index]}
        >
          <Audio src={staticFile(`voice/${scene.audio}`)} />
          <SceneView scene={scene} frames={frames[index]} />
          <Captions text={scene.text} frames={frames[index]} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};