/**
 * Which of the two pages that lead to drawing the person was on last, so that "Back" returns there.
 * What was typed on the idea page, or null for the first page.
 */
let idea: string | null = null

export const wasHome = () => void (idea = null)
export const wasAtIdea = (typed: string) => void (idea = typed)

export const typedIdea = () => idea ?? ''
export const hubRoute = () => (idea === null ? '#/' : '#/idea')
