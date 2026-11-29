import { Hints } from "./Hints";
import { Tour } from "./Tour";
import { Welcome } from "./Welcome";

/** Bienvenida, paseo y pistas del primer arranque (SPEC §9). */
export function Onboarding() {
  return (
    <>
      <Welcome />
      <Tour />
      <Hints />
    </>
  );
}
