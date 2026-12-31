import { render, screen } from '@testing-library/preact'
import { App } from '../../src/app'
import { allObjects, allScenes } from '../../src/content'

test.each(['#/review', '#/review?x=1'])('%s hiện mọi món theo từng bước và mọi cảnh', (hash) => {
  window.location.hash = hash
  render(<App />)

  for (const { name } of [...allObjects, ...allScenes]) {
    expect(screen.getByRole('heading', { name: `${name.vi} · ${name.en}` })).toBeTruthy()
  }
  for (const step of allObjects.flatMap((o) => o.steps)) {
    expect(screen.getAllByText(step.hint, { exact: false }).length).toBeGreaterThan(0)
  }
  // One picture per step, plus the finished one; one per scene.
  const pictures = allObjects.reduce((n, o) => n + o.steps.length + 1, allScenes.length)
  expect(document.querySelectorAll('canvas').length).toBe(pictures)
})
