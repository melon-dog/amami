import { render, screen } from "./mocks/testUtils";
import { WelcomeScreen } from "./WelcomeScreen";

describe("<WelcomeScreen />", () => {
  it("displays slider items", () => {
    render(<WelcomeScreen />);
    expect(screen.getByTestId("slide-1")).toBeInTheDocument();
    expect(screen.getByTestId("slide-2")).toBeInTheDocument();
    expect(screen.getByTestId("slide-3")).toBeInTheDocument();
  });
});
