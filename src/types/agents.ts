export type AgentName =
  | 'Orchestrator'
  | 'Coach Nova'
  | 'Comeback Kai'
  | 'Squad Pulse'
  | 'FormLens'
  | 'NutriSnap'

export interface AgentDecisionLog {
  id: string
  agentName: AgentName
  triggerEvent: string
  timestampIso: string
  inputSummary: string
  outputSummary: string
  reasoning: string
  safetyPassed: boolean
  engineMode: 'local' | 'proxy'
}

export interface AgentReply {
  agentName: AgentName
  text: string
  reasoning: string
  safetyFlags: string[]
  action?: { label: string; kind: 'start_flex' | 'open_train' | 'open_squad' | 'open_fuel' | 'open_formlens' }
  engineMode: 'local' | 'proxy'
}
