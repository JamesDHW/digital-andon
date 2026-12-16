import type { ReactElement } from "react";

import { AndonGuide } from "../ui/AndonGuide.js";
import { AppGuide } from "../ui/AppGuide.js";

type HomePageProps = {
  readonly navigate: (href: string) => void;
};

/** The front page: what andon is and when to press, then what each part of Digital Andon does. */
export const HomePage = ({ navigate }: HomePageProps): ReactElement => (
  <div className="max-w-3xl mx-auto py-16">
    <AndonGuide />
    <AppGuide navigate={navigate} origin={window.location.origin} />
  </div>
);
