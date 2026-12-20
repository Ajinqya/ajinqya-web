import { Icon, iconNames } from "@/components/ui/icon";
import { Text, type TextTone } from "@/components/ui/text";
import { Container, Stack } from "@/components/ui/layout";

export function Foundations() {
  return <Container className="lab-foundations">
    <Stack gap={12}>
      <Stack gap={2}><Text as="p" variant="caption" tone="secondary">Foundations</Text><Text as="h1" variant="display">Type, icons & layout</Text></Stack>
      <Stack gap={6}>
        <Text as="h2" variant="heading">Typography</Text>
        <Text as="p" variant="display">Designed to feel like mine.</Text>
        <Text as="p" variant="heading">Overused Grotesk, with room to breathe.</Text>
        <Text as="p">A living archive of work, thoughts, and things worth returning to.</Text>
        <div className="lab-type-tones">{(["primary", "secondary", "accent", "on-action"] as TextTone[]).map((tone) =>
          <div key={tone} className={tone === "on-action" ? "lab-on-action" : undefined}>
            <Text as="p" tone={tone}>Aa / 0123456789</Text><Text as="code" variant="caption" tone={tone}>{({ primary: "text-normal", secondary: "text-subtle", accent: "text-brand", "on-action": "text-on-brand" })[tone]}</Text>
          </div>)}</div>
        <div className="lab-weight-specimens">{[200, 300, 400].map((weight) => <Stack key={weight} gap={2}>
          <Text as="p" variant="heading" style={{ fontWeight: weight }}>Overused Grotesk</Text><Text variant="caption" tone="secondary">{weight === 200 ? "Thin" : weight === 300 ? "Light" : "Regular"} / {weight}</Text>
        </Stack>)}</div>
      </Stack>
      <Stack gap={6}><Text as="h2" variant="heading">Workbench icons</Text>
        <div className="lab-icon-specimens">{iconNames.map((name) => <Stack key={name} gap={3}><Icon name={name} size="lg" /><Text variant="caption" tone="secondary">{name}</Text></Stack>)}</div>
      </Stack>
      <Stack gap={6}><Text as="h2" variant="heading">Layout</Text>
        <div className="lab-spacing-specimens">{[1, 2, 3, 4, 6, 8, 12, 16].map((units) => <Stack gap={2} key={units}><span style={{ width: `calc(var(--space-unit) * ${units})` }} /><Text variant="caption" tone="secondary">space.{units}</Text></Stack>)}</div>
      </Stack>
    </Stack>
  </Container>;
}
