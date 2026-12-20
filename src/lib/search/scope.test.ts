import { expect, test } from 'vitest'
import { resolveDesign } from '../design/model'
import { fractionsWithoutReplicates, scopeLine } from './scope'

test('the scope line names where each FDR is computed', () => {
  expect(scopeLine(4, { 'FDR:PSM_groups': 'scored_charges', 'FDR:protein': 0.01 }, false)).toBe(
    '4 files, 1 search: PSM FDR per file and per fragment-charge group (FDR:PSM_groups), protein FDR across all files',
  )
  expect(scopeLine(1, { 'FDR:PSM_groups': 'pooled', 'FDR:protein': 0 }, false)).toBe('1 file, 1 search: PSM FDR per file, all PSMs pooled (FDR:PSM_groups), no protein FDR')
  expect(scopeLine(2, {}, true)).toBe('2 files, 1 search: no FDR (no decoys)')
})

test('fractions of a single replicate per condition are noted; with replicates they are not', () => {
  const row = (name: string, condition: string, replicate: number, fraction: number) => ({ id: name, fileName: name, fileSize: 1, condition, replicate, fraction })
  expect(fractionsWithoutReplicates(resolveDesign([row('a', 'x', 1, 1), row('b', 'x', 1, 2), row('c', 'y', 1, 1), row('d', 'y', 1, 2)]))).toMatch(/^The files are fractions/)
  expect(fractionsWithoutReplicates(resolveDesign([row('a', 'x', 1, 1), row('b', 'x', 1, 2), row('c', 'x', 2, 1), row('d', 'x', 2, 2)]))).toBeNull()
  expect(fractionsWithoutReplicates(resolveDesign([row('a', 'x', 1, 1), row('b', 'y', 1, 1)]))).toBeNull()
})

test('with Percolator the PSM FDR is its q-values per file', () => {
  expect(scopeLine(2, { 'FDR:PSM_groups': 'scored_charges', 'FDR:protein': 0.01 }, false, true)).toBe(
    "2 files, 1 search: PSM FDR per file (Percolator's q-values), protein FDR across all files",
  )
})

test('the PSM FDR across the files: FDR:PSM_scope pooled, or auto with ten files or more', () => {
  const line = (files: number, scope: string, rescore = true) => scopeLine(files, { 'FDR:PSM_groups': 'scored_charges', 'FDR:PSM_scope': scope, 'FDR:protein': 0 }, false, rescore)
  expect(line(2, 'pooled')).toBe("2 files, 1 search: PSM FDR across all files (Percolator's q-values), no protein FDR")
  expect(line(9, 'auto')).toBe("9 files, 1 search: PSM FDR per file (Percolator's q-values), no protein FDR")
  expect(line(10, 'auto')).toBe("10 files, 1 search: PSM FDR per file, or across all files if most have too few PSMs (Percolator's q-values), no protein FDR")
  expect(line(24, 'per_file')).toBe("24 files, 1 search: PSM FDR per file (Percolator's q-values), no protein FDR")
  // the app's form has no FDR:PSM_scope: ProSE's default 'auto'
  expect(scopeLine(10, { 'FDR:PSM_groups': 'scored_charges', 'FDR:protein': 0 }, false, true)).toBe(line(10, 'auto'))
  expect(scopeLine(9, { 'FDR:PSM_groups': 'scored_charges', 'FDR:protein': 0 }, false, true)).toBe(line(9, 'auto'))
  // the scope is Percolator's only
  expect(line(24, 'auto', false)).toBe('24 files, 1 search: PSM FDR per file and per fragment-charge group (FDR:PSM_groups), no protein FDR')
})
