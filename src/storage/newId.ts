/** An id for a new drawing. */
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2)
