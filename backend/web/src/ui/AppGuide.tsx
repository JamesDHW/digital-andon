import type { ReactElement } from "react";

import { GuideLink, GuideList, GuideSection, GuideTopic, Keys, LightLine, Strong } from "./Guide.js";
import { DEFAULT_SHORTCUTS } from "./ui.constants.js";
import { lightName } from "../domain/lightNames.js";
import { BookOpen } from "lucide-react";

type AppGuideProps = {
  readonly navigate: (href: string) => void;
  /** Where this console is served from, for the API example. */
  readonly origin: string;
};

/** What Digital Andon is, one part of the app at a time. */
export const AppGuide = ({ navigate, origin }: AppGuideProps): ReactElement => {
  const example = [
    `curl -X PUT ${origin}/api/v1/items/pr-123 \\`,
    `  -H "Authorization: Bearer $ANDON_TOKEN" \\`,
    `  -H "Content-Type: application/json" \\`,
    `  -d '{"colour": "amber", "text": "In review: https://github.com/…/pull/123"}'`,
  ].join("\n");
  return (
    <GuideSection title="What is Digital Andon">
      <aside className="mt-6 flex gap-3 rounded-lg border border-border bg-blue-950 p-4 leading-relaxed text-ink-secondary font-bold">
        <BookOpen size={18} className="mt-1 shrink-0 text-white" aria-hidden="true" />
        <p>
          An always-visible menu bar item on your Mac that shows the andon lights of your team, giving you constant visibility of the team's state and who to
          help. Paired with a web app that shows the history of the team's statuses.
        </p>
      </aside>

      <GuideTopic title="When to pull: anything unexpected">
        <p>If you are ever unsure, pull Andon – the person who responds will tell you if you were right to pull.</p>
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
      </GuideTopic>

      <GuideTopic title="What happens when you pull">
        <ol className="list-decimal space-y-1 pl-5">
          <li>Your light changes in everyone's menu bar.</li>
          <li>
            Your Team Lead might <Strong>"join"</Strong> you (displayed in the menu bar), so the rest of the team knows help has arrived.
          </li>
          <li>You fix the immediate issue together and go back to green.</li>
          <li>It's recorded here, so the team can see what keeps getting in the way and fix the cause.</li>
        </ol>
        <p>
          Pressing isn't admitting failure or it isn't interrupting. Your Team Lead works to your schedule: the light is how you tell them where to go.
        </p>
        <p>
          Giving them an unambiguous signal of what you need helps them prioritise their time to help the team succeed.
        </p>
      </GuideTopic>

      <GuideTopic title="Status and context">
        <p>
          Your <Strong>status</Strong> is one light, the squircle in your menu bar: Clear, Disrupted or Blocked. Step it with <Keys>⌃⌥↑</Keys> and{" "}
          <Keys>⌃⌥↓</Keys> from any app, or use the buttons in the dropdown. <Keys>⌃⌥O</Keys> switches you Off, which hides you from everyone; locking your
          screen does the same and unlocking puts your light back.
        </p>
        <p>
          Your <Strong>context</Strong> is a line saying what's going on, set with <Keys>⌃⌥S</Keys>. Going Blocked opens the box for you. It stays while
          you're Disrupted, Blocked or Off, and clears when you go back to Clear.
        </p>
      </GuideTopic>

      <GuideTopic title="Work items">
        <p>
          Context says what you're doing; work items say what you're <Strong>waiting on</Strong>: a review, access, an answer. <Keys>⌃⌥I</Keys> adds one.
        </p>
        <GuideList>
          <li>
            <Strong>Disrupting or blocking.</Strong> Each item is Disrupted (it slows you down) or Blocked (it stops you). New items start Disrupted; click
            the colour to make one Blocked.
          </li>
          <li>
            <Strong>Your light follows your items.</Strong> It can't go below your most blocking item: with a Blocked item, Clear and Disrupted are greyed
            out. Ask for a lower light anyway and the items in the way flash.
          </li>
          <li>
            <Strong>Dismissing.</Strong> Click an item's ✕, or press ↩ on the highlighted one. Once every item in the way is gone, the light you asked for
            goes through. Nothing expires: an item stays until you dismiss it.
          </li>
        </GuideList>
        <p>While you're Off your items stay listed, so someone can unblock you overnight.</p>
      </GuideTopic>

      <GuideTopic title="Follow your team">
        <p>
          Open <Strong>Following</Strong> from the people icon in the dropdown and switch on the people you work with. Each appears in your menu bar while
          they're working, as their face with their light as the ring around it, most urgent first. Nobody is told who follows them.
        </p>
        <p>
          When someone you follow goes Blocked you get a notification. <Strong>Join</Strong> them from it, from the dropdown or with <Keys>⌃⌥J</Keys>: your
          face sits behind theirs everywhere, so the rest of the team can see help is there.
        </p>
      </GuideTopic>

      <GuideTopic title="Customised keyboard shortcuts">
        <p>Everything has a shortcut that works from any app. These are the defaults; change any of them in the Mac app under Settings → Shortcuts.</p>
        <table className="w-full text-sm">
          <tbody className="divide-y divide-border">
            {DEFAULT_SHORTCUTS.map((shortcut) => (
              <tr key={shortcut.keys}>
                <td className="w-24 py-2">
                  <Keys>{shortcut.keys}</Keys>
                </td>
                <td className="py-2">{shortcut.does}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </GuideTopic>

      <GuideTopic title="The console">
        <p>
          This web app. The{" "}
          <GuideLink href="/team" navigate={navigate}>
            Team
          </GuideLink>{" "}
          board shows everyone's light live. Three pages show the history:
        </p>
        <GuideList>
          <li>
            <GuideLink href="/timeline" navigate={navigate}>
              Timeline
            </GuideLink>
            : where people's lights have been, and for how long.
          </li>
          <li>
            <GuideLink href="/switching" navigate={navigate}>
              Context switching
            </GuideLink>
            : who one person joined, when, and what each of those people was working on.
          </li>
          <li>
            <GuideLink href="/items" navigate={navigate}>
              Waiting on
            </GuideLink>
            : how many things each person was waiting on, and how long each one took.
          </li>
        </GuideList>
      </GuideTopic>

      <GuideTopic title="Set your lantern with an API key">
        <p>
          Create a personal token on the{" "}
          <GuideLink href="/tokens" navigate={navigate}>
            API tokens
          </GuideLink>{" "}
          page and your own scripts can add and clear work items for you, or set your context. An item raises your light to its colour, and clearing it drops
          you back to the light you chose. A token acts only as you, and can't lower the light you set yourself.
        </p>
        <pre className="overflow-x-auto rounded-md border border-border bg-surface-raised px-3 py-2 text-xs text-ink">{example}</pre>
        <p>A typical use is a scheduled job that adds an item for each of your open pull requests and clears it when the pull request closes.</p>
      </GuideTopic>
    </GuideSection>
  );
};
