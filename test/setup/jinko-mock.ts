import { startJinkoMock, stopJinkoMock } from '../utils/jinko-mock'

export async function setup() {
  await startJinkoMock()
}

export async function teardown() {
  await stopJinkoMock()
}
