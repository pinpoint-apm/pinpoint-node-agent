/**
 * Pinpoint Node.js Agent
 * Copyright 2020-present NAVER Corp.
 * Apache License v2.0
 */

import type { Config } from '../../config-builder';
import type { AppProcessRuntimeInfo } from './app-process-runtime-info';

export declare class AgentInfo {
  constructor(agentId: string, agentName: string, applicationName: string, serviceType: number, container: boolean, agentStartTime: string, agentVersion: string, hostname: string, ip: string, pid: number, vmVersion: string, appProcessRuntimeInfo?: AppProcessRuntimeInfo);

  isAgentInfo(): true;
  getAgentId(): string;
  getAgentName(): string;
  getApplicationName(): string;
  getApplicationServiceType(): number;
  getAgentStartTime(): string;
  cloneWithAppProcessRuntimeInfo(appProcessRuntimeInfo: AppProcessRuntimeInfo): AgentInfo;
  toProtocolBuffer(): unknown;
}

export declare class AgentInfoBuilder {
  constructor(config: Config, agentStartTime: string);

  build(): AgentInfo;
}
