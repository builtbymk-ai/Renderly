import { render } from "@testing-library/react";
import { ColorModeToggle } from "../src/components/ColorModeToggle";
import { CompressorApp } from "../src/components/CompressorApp";
import { LanguageWidget } from "../src/components/LanguageWidget";
import { ColorModeProvider } from "../src/hooks/useColorMode";
import { LanguageProvider } from "../src/i18n/LanguageContext";

/** Mirrors the provider tree in App.tsx so component tests behave like the app. */
export function AppUnderTest({ withWidget = false }: { withWidget?: boolean }) {
  return (
    <ColorModeProvider>
      <LanguageProvider>
        {withWidget && <LanguageWidget />}
        <ColorModeToggle />
        <CompressorApp />
      </LanguageProvider>
    </ColorModeProvider>
  );
}

export function renderApp({ withWidget = false }: { withWidget?: boolean } = {}) {
  return render(<AppUnderTest withWidget={withWidget} />);
}
