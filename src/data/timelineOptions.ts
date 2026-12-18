export const TIMELINE_ACTORS = [
  'Daniel Reeves',
  'Mara Ellis',
  'Ethan Reeves',
  'Noah Sen',
] as const

export type TimelineActor = (typeof TIMELINE_ACTORS)[number]

export const TIMELINE_ACTIONS = [
  "Visits Daniel's apartment and argues with him",
  "Visits Daniel's apartment and tries to dissuade him from reopening the old theatre incident",
  "Arrives at Daniel's apartment after Daniel contacts him about the recovered recording",
  'Confronts Daniel about the recovered recording',
  'Attempts to persuade Daniel not to reopen the old theatre incident',
  'Stages the scene as an accident',
  "Leaves Daniel's apartment",
  'Argues with Daniel',
  "Arrives at Daniel's apartment",
  "Visits Daniel's apartment",
] as const

export type TimelineAction = (typeof TIMELINE_ACTIONS)[number]