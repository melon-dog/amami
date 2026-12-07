// The web bundle imports UI primitives directly instead of through the
// `@amami/components` barrel: the barrel re-exports the whole app UI and would
// pull Redux/Taquito into the standalone landing. Add the app primitives the
// landing or legal pages need here.
export { ButtonLink } from "../../libs/components/src/ui/button";
export { Separator } from "../../libs/components/src/ui/primitives";
