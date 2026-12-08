/**
 * Pinpoint Node.js Agent
 * Copyright 2020-present NAVER Corp.
 * Apache License v2.0
 */

export declare class AppProcessRuntimeInfo {
  constructor(serverInfo: string, vmArgs: string[]);

  toProtocolBuffer(): unknown;
}

export declare class AppProcessRuntimeInfoBuilder {
  build(): AppProcessRuntimeInfo;
}
