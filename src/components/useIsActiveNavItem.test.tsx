import { useEffect } from "react";

import { LocationSync, useIsActiveNavItem } from "./useIsActiveNavItem";
import { act, render, screen, waitFor } from "../mocks/testUtils";

let homeRenders = 0;
let nftsRenders = 0;

const Item = ({ to }: { to: string }) => {
  const isActive = useIsActiveNavItem(to);

  useEffect(() => {
    if (to === "/home") {
      homeRenders += 1;
    } else {
      nftsRenders += 1;
    }
  });

  return (
    <p>
      {to}:{String(isActive)}
    </p>
  );
};

it("re-renders only the item whose active state changed", async () => {
  window.location.hash = "#/home";

  render(
    <>
      <LocationSync />
      <Item to="/home" />
      <Item to="/nfts" />
    </>
  );

  await waitFor(() => expect(screen.getByText("/home:true")).toBeInTheDocument());

  const homeRendersBefore = homeRenders;
  const nftsRendersBefore = nftsRenders;

  act(() => {
    window.location.hash = "#/nfts";
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  });

  await waitFor(() => expect(screen.getByText("/nfts:true")).toBeInTheDocument());

  expect(homeRenders).toBe(homeRendersBefore + 1);
  expect(nftsRenders).toBe(nftsRendersBefore + 1);
});
