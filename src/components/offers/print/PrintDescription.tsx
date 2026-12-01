import { hasInlineHtml, parseDescription, sanitizeInlineHtml, type Block } from "@/components/offers/OfferDescription";
import styles from "./OfferPrintSheet.module.css";

/** Linia opisu z zachowanym formatowaniem z Galactiki (tylko b/strong/i/em/u). */
function Rich({ text }: { text: string }) {
  return hasInlineHtml(text) ? <span dangerouslySetInnerHTML={{ __html: sanitizeInlineHtml(text) }} /> : <>{text}</>;
}

const BULLET_RE = /^[-•*]\s+/;

/**
 * Agenci wpisują w Galactice punkty z pustą linią między nimi („- salon\n\n- kuchnia”),
 * więc parser widzi każdy punkt jako osobny akapit. Na kartce sąsiednie punkty łączymy
 * w jedną listę - bez tego każdy punkt miał odstęp akapitu i opis rozciągał się o kartkę.
 */
function mergeBulletParagraphs(blocks: Block[]): Block[] {
  const out: Block[] = [];
  for (const b of blocks) {
    const items =
      b.type === "list"
        ? b.items
        : b.type === "paragraph" && b.lines.every((l) => BULLET_RE.test(l))
          ? b.lines.map((l) => l.replace(BULLET_RE, ""))
          : null;
    const prev = out[out.length - 1];
    if (!items) out.push(b);
    else if (prev?.type === "list") prev.items.push(...items);
    else out.push({ type: "list", items: [...items] });
  }
  return out;
}

/**
 * Pełny opis agenta w wersji do druku. Ten sam parser co na stronie oferty (akapity,
 * podtytuły, listy), skład według zasad druku: akapit od akapitu 3 mm, podtytuł trzy razy
 * bliżej swojego tekstu niż poprzedniego.
 */
export function PrintDescription({ text }: { text: string }) {
  const blocks = mergeBulletParagraphs(parseDescription(text));
  if (blocks.length === 0) return null;

  return (
    <div className={styles.description}>
      {blocks.map((b, i) => {
        if (b.type === "heading") {
          return (
            <h2 key={i} className={styles.descHeading}>
              {b.number ? `${Number(b.number)}. ` : null}
              <Rich text={b.text} />
            </h2>
          );
        }
        if (b.type === "list") {
          return (
            <ul key={i} className={styles.descList}>
              {b.items.map((item, j) => (
                <li key={j}>
                  <Rich text={item} />
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={i} className={styles.descParagraph}>
            {b.lines.map((line, j) => (
              <span key={j}>
                <Rich text={line} />
                {j < b.lines.length - 1 ? <br /> : null}
              </span>
            ))}
          </p>
        );
      })}
    </div>
  );
}
