import { BookOpen } from "lucide-react";
import type { ReactElement } from "react";

import { lightName } from "../domain/lightNames.js";
import { GuideList, GuideSection, LightLine, Strong } from "./Guide.js";
import { BOARD_LIT_STATION, BOARD_STATIONS, SIGNAL_COLOUR } from "./ui.constants.js";

/** What andon is, and when to pull: the front page starts from the idea, not the tool. */
export const AndonGuide = (): ReactElement => (
  <>
    <h1 className="text-5xl font-semibold tracking-tight">Digital Andon</h1>
    <img src="/andon.png" alt="Andon Board" className="mx-auto my-6" />
    <aside className="mt-6 flex gap-3 rounded-lg border border-border bg-blue-950 p-4 leading-relaxed text-ink-secondary">

      <BookOpen size={18} className="mt-1 shrink-0 text-white" aria-hidden="true" />

      <div className="space-y-3">
        <p>
          <Strong>Andon is the surfacing and visualisation of problems occurring on the production line.</Strong>
        </p>
        <p>
          Someone on the production line detects an abnormal situation (e.g. a defect). They pull the Andon chord to stop producing further defects. 
          With the Team Lead (e.g. Tech Lead), they resolve the immediate issue, then problem solve the root cause to prevent it reoccurring.
        </p>
        <p>
          Any Andon pull is a potential trigger for problem solving.
        </p>
      </div>
    </aside>


    <GuideSection title="How often is normal">
      <p>
        Several times a day. At Toyota's Kentucky plant, each person pulls the andon about 12 times a shift, and only around one of those pulls stops the
        line.
      </p>
      <p>
        Two minutes over on a five-minute job is worth a press. So is a CI failure you don't understand, a ticket that turned out bigger than it looked, or a
        review that has taken longer than usual.
      </p>
      <p>A board that stays green all day doesn't mean there were no problems. It means nobody saw them.</p>
    </GuideSection>

    <GuideSection title="What counts as a 'problem'">
      <aside className="mt-6 flex gap-3 rounded-lg border border-border bg-blue-950 p-4 leading-relaxed text-ink-secondary">
        <BookOpen size={18} className="mt-1 shrink-0 text-white" aria-hidden="true" />

        <p>
          A <Strong>defect</Strong> is a gap from the standard: something produced that doesn't meet the quality or safety the next team needs. 
        </p>
      </aside>
      <p>
        Each station's Definition of Done says what that standard is.
      </p>
      <GuideList>
        <li>An epic reaches the Archi Team with edge cases missing from the PO Team</li>
        <li>An epic reaches the TR Team with no tech strategy from the Archi Team</li>
        <li>A ticket reaches the Dev Team with a tech step missing from the TR Team</li>
        <li>A pull request reaches the CR Team without passing CI</li>
      </GuideList>
      <p>
        At best a defect costs rework. At worst it harms the end user. The closer to the source it is caught, the cheaper it is to contain and correct.
      </p>
    </GuideSection>
  </>
);
