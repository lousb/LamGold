import { PortableTextBlock } from "next-sanity";
import { CustomPortableText } from "./custom-portable-text";
import s from "./home.module.css";

export type StorySectionBlock = {
  _type: "storySection";
  _key: string;
  heading?: string | null;
  body?: PortableTextBlock[] | null;
};

/**
 * Home page builder block. Heading top left; body in columns 17-24 at the
 * bottom (mobile: full width at the bottom).
 */
export function StorySection({ block }: { block: StorySectionBlock }) {
  const { heading, body } = block;

  return (
    <section className={`grid ${s.story}`} id="story">
      {heading ? <h2 className={s.storyHeading}>{heading}</h2> : null}
      <div className={s.storyBody}>
        {body ? <CustomPortableText value={body} /> : null}
      </div>
    </section>
  );
}

export default StorySection;
