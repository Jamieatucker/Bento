import { describe, expect, it } from 'vitest'
import { useCrudSubmit, useFormFields } from '../src/hooks/useCrudForm'

// Hooks are exercised indirectly via feature pages; these light tests cover
// the pure option contracts by importing the module (tree-shaken safely).

describe('CRUD form hooks module', () => {
  it('exports shared form helpers for feature pages', () => {
    expect(typeof useFormFields).toBe('function')
    expect(typeof useCrudSubmit).toBe('function')
  })
})
