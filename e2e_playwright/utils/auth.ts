import path from 'path'

export const workerAuthFile = (projectName: string, workerIndex: number) =>
  path.join(__dirname, '..', '.auth', `${projectName}-worker-${workerIndex}.json`)
