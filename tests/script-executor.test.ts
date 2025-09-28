import { Cl } from "@stacks/transactions";
import { beforeEach, describe, expect, it } from "vitest";

const accounts = simnet.getAccounts();
const deployer = accounts.get("deployer")!;
const alice = accounts.get("wallet_1")!;
const bob = accounts.get("wallet_2")!;

const scriptExecutorContract = Cl.contractPrincipal(deployer, "script-executor");

describe("Bitcoin Script Executor", () => {
  beforeEach(() => {
    // Setup for each test - no special initialization needed for executor
  });

  it("ensures simnet is well initialised", () => {
    expect(simnet.blockHeight).toBeDefined();
  });

  it("prepares execution context successfully", () => {
    const result = simnet.callPublicFn(
      "script-executor",
      "prepare-execution-context",
      [Cl.uint(1), Cl.bufferFromHex("76a914"), Cl.bufferFromHex("00")],
      alice
    );
    
    expect(result.result).toBeOk(Cl.tuple({
      step: Cl.uint(0),
      "stack-pointer": Cl.uint(0),
      "script-position": Cl.uint(0),
      status: Cl.uint(1)
    }));
  });

  it("executes simple OP_DUP script successfully", () => {
    const result = simnet.callPublicFn(
      "script-executor",
      "execute-script",
      [Cl.bufferFromHex("76"), Cl.bufferFromHex("00")], // Simple OP_DUP script
      alice
    );
    
    expect(result.result).toBeOk(Cl.bool(true));
    expect(result.events.length).toBe(0); // No external events expected
  });

  it("executes OP_HASH160 script successfully", () => {
    const result = simnet.callPublicFn(
      "script-executor",
      "execute-script", 
      [Cl.bufferFromHex("a9"), Cl.bufferFromHex("00")], // OP_HASH160 script
      alice
    );
    
    expect(result.result).toBeOk(Cl.bool(true));
  });

  it("executes OP_EQUAL script successfully", () => {
    const result = simnet.callPublicFn(
      "script-executor",
      "execute-script",
      [Cl.bufferFromHex("87"), Cl.bufferFromHex("00")], // OP_EQUAL script
      alice
    );
    
    expect(result.result).toBeOk(Cl.bool(true));
  });

  it("executes OP_CHECKSIG script successfully", () => {
    const result = simnet.callPublicFn(
      "script-executor",
      "execute-script",
      [Cl.bufferFromHex("ac"), Cl.bufferFromHex("00")], // OP_CHECKSIG script
      alice
    );
    
    expect(result.result).toBeOk(Cl.bool(true));
  });

  it("verifies execution result after successful execution", () => {
    // First execute a script
    const executeResult = simnet.callPublicFn(
      "script-executor", 
      "execute-script",
      [Cl.bufferFromHex("76"), Cl.bufferFromHex("00")], // OP_DUP
      alice
    );
    expect(executeResult.result).toBeOk(Cl.bool(true));

    // Then verify the result using execution-id 0 (first execution)
    const verifyResult = simnet.callPublicFn(
      "script-executor",
      "verify-execution-result",
      [Cl.uint(0)],
      alice
    );
    
    expect(verifyResult.result).toBeOk(Cl.bool(true));
  });

  it("gets execution status correctly", () => {
    // Execute a script first
    const executeResult = simnet.callPublicFn(
      "script-executor",
      "execute-script", 
      [Cl.bufferFromHex("76"), Cl.bufferFromHex("00")], // OP_DUP
      bob
    );
    expect(executeResult.result).toBeOk(Cl.bool(true));

    // Get the execution status (should be 2 = completed)
    const statusResult = simnet.callReadOnlyFn(
      "script-executor",
      "get-execution-status",
      [Cl.uint(1)], // execution-id 1 (second execution)
      alice
    );
    
    expect(statusResult.result).toBeOk(Cl.uint(2)); // Status 2 = completed
  });

  it("gets initial stack pointer correctly", () => {
    // Execute a script first
    const executeResult = simnet.callPublicFn(
      "script-executor",
      "execute-script",
      [Cl.bufferFromHex("76"), Cl.bufferFromHex("00")], // OP_DUP
      alice
    );
    expect(executeResult.result).toBeOk(Cl.bool(true));

    // Get stack pointer (should start at 0)
    const stackResult = simnet.callReadOnlyFn(
      "script-executor",
      "get-stack-pointer", 
      [Cl.uint(2)], // execution-id 2 (third execution)
      alice
    );
    
    expect(stackResult.result).toBeOk(Cl.uint(0));
  });

  it("handles empty script execution", () => {
    const result = simnet.callPublicFn(
      "script-executor",
      "execute-script",
      [Cl.bufferFromHex(""), Cl.bufferFromHex("00")], // Empty script
      alice  
    );
    
    expect(result.result).toBeOk(Cl.bool(true));

    // Verify the empty script execution completed
    const verifyResult = simnet.callPublicFn(
      "script-executor",
      "verify-execution-result", 
      [Cl.uint(3)], // execution-id 3
      alice
    );
    expect(verifyResult.result).toBeOk(Cl.bool(true));
  });

  it("handles unknown opcodes gracefully", () => {
    // Execute script with unknown opcode (0xFF)
    const result = simnet.callPublicFn(
      "script-executor",
      "execute-script",
      [Cl.bufferFromHex("ff"), Cl.bufferFromHex("00")], // Unknown opcode
      alice
    );
    
    // Should still succeed as unknown opcodes are treated as no-ops
    expect(result.result).toBeOk(Cl.bool(true));
  });

  it("handles multiple opcode script execution", () => {
    // Execute script with multiple opcodes: OP_DUP + OP_HASH160
    const result = simnet.callPublicFn(
      "script-executor",
      "execute-script", 
      [Cl.bufferFromHex("76a9"), Cl.bufferFromHex("00")], // OP_DUP + OP_HASH160
      alice
    );
    
    // Should execute successfully (only first opcode in our simplified implementation)
    expect(result.result).toBeOk(Cl.bool(true));
  });

  it("handles non-existent execution context queries", () => {
    // Try to get status of non-existent execution
    const statusResult = simnet.callReadOnlyFn(
      "script-executor",
      "get-execution-status",
      [Cl.uint(999)], // Non-existent execution-id
      alice
    );
    
    expect(statusResult.result).toBeErr(Cl.uint(2003)); // ERR_EXECUTION_FAILED

    // Try to get stack pointer of non-existent execution
    const stackResult = simnet.callReadOnlyFn(
      "script-executor",
      "get-stack-pointer",
      [Cl.uint(999)], // Non-existent execution-id
      alice
    );
    
    expect(stackResult.result).toBeErr(Cl.uint(2003)); // ERR_EXECUTION_FAILED
  });

  it("handles stack value queries correctly", () => {
    // Execute a script first
    const executeResult = simnet.callPublicFn(
      "script-executor",
      "execute-script",
      [Cl.bufferFromHex("76"), Cl.bufferFromHex("00")], // OP_DUP
      alice
    );
    expect(executeResult.result).toBeOk(Cl.bool(true));

    // Try to get stack value (should be empty initially)
    const stackValueResult = simnet.callReadOnlyFn(
      "script-executor",
      "get-stack-value",
      [Cl.uint(5), Cl.uint(0)], // execution-id 5, position 0
      alice
    );
    
    // Should return error as stack is empty
    expect(stackValueResult.result).toBeErr(Cl.uint(2001)); // ERR_STACK_UNDERFLOW
  });

  it("executes complex P2PKH-like script pattern", () => {
    // Simulate a simplified P2PKH script execution
    // OP_DUP OP_HASH160 (we only execute the first opcode in our implementation)
    const result = simnet.callPublicFn(
      "script-executor",
      "execute-script",
      [Cl.bufferFromHex("76a914"), Cl.bufferFromHex("00")], // Start of P2PKH pattern
      alice
    );
    
    expect(result.result).toBeOk(Cl.bool(true));

    // Verify execution completed
    const verifyResult = simnet.callPublicFn(
      "script-executor",
      "verify-execution-result",
      [Cl.uint(6)], // execution-id 6
      alice
    );
    expect(verifyResult.result).toBeOk(Cl.bool(true));
  });

  it("maintains execution counter correctly", () => {
    const initialExecutions = 7; // Based on previous tests

    // Execute multiple scripts and verify they get different execution IDs
    for (let i = 0; i < 3; i++) {
      const result = simnet.callPublicFn(
        "script-executor",
        "execute-script",
        [Cl.bufferFromHex("76"), Cl.bufferFromHex("00")], // OP_DUP
        alice
      );
      expect(result.result).toBeOk(Cl.bool(true));

      // Verify this execution exists
      const statusResult = simnet.callReadOnlyFn(
        "script-executor",
        "get-execution-status",
        [Cl.uint(initialExecutions + i)],
        alice
      );
      expect(statusResult.result).toBeOk(Cl.uint(2)); // Status 2 = completed
    }
  });
});