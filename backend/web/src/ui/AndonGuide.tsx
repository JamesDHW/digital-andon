import type { ReactElement } from "react";

import { lightName } from "../domain/lightNames.js";
import { GuideList, GuideSection, LightLine, Strong } from "./Guide.js";
import { BOARD_LIT_STATION, BOARD_STATIONS, SIGNAL_COLOUR } from "./ui.constants.js";

/** What andon is, and when to press: the front page starts from the idea, not the tool. */
export const AndonGuide = (): ReactElement => (
  <>
    <h1 className="text-3xl font-semibold tracking-tight">Andon</h1>
    <AndonBoard />
    <div className="mt-6 space-y-3 leading-relaxed text-ink-secondary">
      <p>
        <Strong>Andon</Strong> is how a production line makes its problems visible. Someone spots something abnormal, signals it, and the Team Lead comes to
        them. Together they deal with the immediate issue; afterwards the Team Lead problem-solves the root cause so it doesn't happen again.
      </p>
      <p>The signal is the whole point. A problem nobody can see can't be fixed.</p>
    </div>

    <GuideSection title="What counts as a problem">
      <p>
        A <Strong>defect</Strong> is a gap from the standard: something produced that doesn't meet the quality or safety the next team needs. Each station's
        Definition of Done says what that standard is.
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

    <GuideSection title="When to press: anything unexpected">
      <p>Don't wait until you're sure it's a defect. If what happened isn't what you expected to happen, press.</p>
      <ul className="space-y-1">
        <LightLine colour="green" name={lightName("green")}>
          work is going as expected.
        </LightLine>
        <LightLine colour="amber" name={lightName("amber")}>
          something unexpected is slowing you down.
        </LightLine>
        <LightLine colour="red" name={lightName("red")}>
          you can't continue without someone else.
        </LightLine>
      </ul>
      <p>Then write one line of context so the person coming knows what they're walking into.</p>
      <p>
        Press even if you can fix it yourself. Go amber, say why, go back to green when it's sorted. It takes seconds, and it means the problem is on record
        for problem-solving later instead of disappearing.
      </p>
    </GuideSection>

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

    <GuideSection title="What happens when you press">
      <ol className="list-decimal space-y-1 pl-5">
        <li>Your light changes in everyone's menu bar.</li>
        <li>
          Your Team Lead <Strong>joins</Strong> you, so the rest of the team knows help has arrived.
        </li>
        <li>You fix the immediate issue together and go back to green.</li>
        <li>It's recorded here, so the team can see what keeps getting in the way and fix the cause.</li>
      </ol>
      <p>
        Pressing isn't admitting failure, and it isn't interrupting. Your Team Lead works to your schedule: the light is how you tell them where to go.
      </p>
    </GuideSection>
  </>
);

/** A factory andon board: every station has a number, and the one that needs help is lit. */
const AndonBoard = (): ReactElement => (
  <div
    role="img"
    aria-label={`An andon board with ${BOARD_STATIONS.length} stations. Station ${BOARD_LIT_STATION} is lit.`}
    className="mt-6 grid w-fit grid-cols-6 gap-1 rounded-lg border border-border bg-surface-sunken p-2"
  >
    {BOARD_STATIONS.map((station) => (
      <BoardStation key={station} station={station} />
    ))}
  </div>
);

type BoardStationProps = {
  readonly station: number;
};

const BoardStation = ({ station }: BoardStationProps): ReactElement => {
  const isLit = station === BOARD_LIT_STATION;
  return (
    <span
      className={`flex h-9 w-12 items-center justify-center rounded text-sm font-semibold ${isLit ? "text-white" : "bg-surface-raised text-ink-muted"}`}
      style={isLit ? { background: SIGNAL_COLOUR.amber } : undefined}
    >
      {station}
    </span>
  );
};
