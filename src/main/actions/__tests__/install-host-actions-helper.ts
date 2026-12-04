import fs from 'node:fs'
import path from 'node:path'
import { writeBareNameExecutableFixture } from '../../__tests__/harness/executable-fixture'
import {
  installFakeActionsHelper,
  type FakeActionsHelper
} from '../../__tests__/harness/fake-actions-helper'

/**
 * The fake actions helper, startable on this host. The runtime under test composes as on a Mac and
 * looks for the bare `actions-helper`, which Windows can only start through an `.exe` beside it.
 */
export function installHostActionsHelper(root: string): FakeActionsHelper {
  const helper = installFakeActionsHelper(root)
  if (process.platform === 'win32') {
    const file = path.join(root, 'scripts', 'actions-helper', 'actions-helper')
    writeBareNameExecutableFixture(file, fs.readFileSync(file, 'utf8'))
  }
  return helper
}
