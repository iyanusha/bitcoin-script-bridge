import { describe, expect, it } from "vitest";

const accounts = simnet.getAccounts();
const address1 = accounts.get("wallet_1")!;

describe("Script Executor Tests", () => {
  it("ensures simnet is well initialised", () => {
    expect(simnet.blockHeight).toBeDefined();
  });

  it("prepares execution context successfully", () => {
    const { result } = simnet.callPublicFn(
      "script-executor",
      "prepare-execution-context",
      [1, "0x76a914", "0x00"],
      address1
    );
    
    expect(result).toBeOk({
      step: 0,
      "stack-pointer": 0,
      "script-position": 0,
      status: 1
    });
  });

  it("executes simple script successfully", () => {
    const { result } = simnet.callPublicFn(
      "script-executor",
      "execute-script",
      ["0x76", "0x00"], // Simple OP_DUP script
      address1
    );
    
    expect(result).toBeOk(true);
  });

  it("verifies execution result", () => {
    // First execute a script
    simnet.callPublicFn(
      "script-executor", 
      "execute-script",
      ["0x76", "0x00"],
      address1
    );

    // Then verify the result
    const { result } = simnet.callPublicFn(
      "script-executor",
      "verify-execution-result",
      [0], // execution-id 0
      address1
    );
    
    expect(result).toBeOk(true);
  });

  it("gets execution status", () => {
    // Execute a script first
    simnet.callPublicFn(
      "script-executor",
      "execute-script", 
      ["0x76", "0x00"],
      address1
    );

    // Get the execution status
    const { result } = simnet.callReadOnlyFn(
      "script-executor",
      "get-execution-status",
      [1], // execution-id 1
      address1
    );
    
    expect(result).toBeOk(2); // Status 2 = completed
  });

  it("gets stack pointer", () => {
    // Execute a script first
    simnet.callPublicFn(
      "script-executor",
      "execute-script",
      ["0x76", "0x00"], 
      address1
    );

    // Get stack pointer
    const { result } = simnet.callReadOnlyFn(
      "script-executor",
      "get-stack-pointer", 
      [2], // execution-id 2
      address1
    );
    
    expect(result).toBeOk(0);
  });

  it("handles empty script execution", () => {
    const { result } = simnet.callPublicFn(
      "script-executor",
      "execute-script",
      ["0x", "0x00"], // Empty script
      address1  
    );
    
    expect(result).toBeOk(true);
  });

  it("handles non-existent execution context", () => {
    const { result } = simnet.callReadOnlyFn(
      "script-executor",
      "get-execution-status",
      [999], // Non-existent execution-id
      address1
    );
    
    expect(result).toBeErr(2003); // ERR_EXECUTION_FAILED
  });

  it("handles stack operations correctly", () => {
    // Execute script with hash160 operation 
    simnet.callPublicFn(
      "script-executor",
      "execute-script",
      ["0xa9", "0x00"], // OP_HASH160
      address1
    );

    // Check that execution completed
    const { result } = simnet.callPublicFn(
      "script-executor",
      "verify-execution-result",
      [3], // execution-id should be 3 now
      address1  
    );
    
    expect(result).toBeOk(true);
  });
});