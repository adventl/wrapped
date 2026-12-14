import { Title } from '@mantine/core'

/** The small heading at the top of each editor column. */
export function PanelTitle({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <Title id={id} order={2} fz="xs" tt="uppercase" c="dimmed" lts="0.08em">
      {children}
    </Title>
  )
}
