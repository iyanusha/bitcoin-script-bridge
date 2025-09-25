import { describe, expect, it } from "vitest";

const accounts = simnet.getAccounts();
const address1 = accounts.get("wallet_1")!;

describe("Script Parser Tests", () => {
  it("ensures simnet is well initialised", () => {
    expect(simnet.blockHeight).toBeDefined();
  });

  it("validates individual opcodes correctly", () => {
    // Test valid opcode
    const { result: validResult } = simnet.callReadOnlyFn(
      "script-parser",
      "is-valid-opcode",
      [0x76], // OP_DUP
      address1
    );
    expect(validResult).toBeBool(true);

    // Test invalid opcode
    const { result: invalidResult } = simnet.callReadOnlyFn(
      "script-parser", 
      "is-valid-opcode",
      [0xFF], // Invalid opcode
      address1
    );
    expect(invalidResult).toBeBool(false);
  });

  it("returns correct opcode names", () => {
    const { result } = simnet.callReadOnlyFn(
      "script-parser",
      "get-opcode-name", 
      [0x76], // OP_DUP
      address1
    );
    expect(result).toBeAscii("OP_DUP");

    const { result: unknownResult } = simnet.callReadOnlyFn(
      "script-parser",
      "get-opcode-name",
      [0xFF], // Unknown opcode
      address1  
    );
    expect(unknownResult).toBeAscii("UNKNOWN");
  });

  it("analyzes script complexity correctly", () => {
    // Test empty script
    const { result: emptyResult } = simnet.callReadOnlyFn(
      "script-parser",
      "analyze-script-complexity",
      ["0x"],
      address1
    );
    expect(emptyResult).toBeOk({
      length: 0,
      "unique-opcodes": 0,
      "complexity-score": 0
    });

    // Test simple script
    const { result: simpleResult } = simnet.callReadOnlyFn(
      "script-parser", 
      "analyze-script-complexity",
      ["0x76a914"], // OP_DUP OP_HASH160 PUSH20
      address1
    );
    expect(simpleResult).toBeOk({
      length: 4,
      "unique-opcodes": 1,
      "complexity-score": 14
    });
  });

  it("identifies P2PKH script type correctly", () => {
    // Standard P2PKH script pattern (25 bytes)
    const p2pkhScript = "0x76a914" + "00".repeat(20) + "88ac";
    
    const { result } = simnet.callReadOnlyFn(
      "script-parser",
      "get-script-type",
      [p2pkhScript],
      address1
    );
    expect(result).toBeOk(1); // SCRIPT_TYPE_P2PKH
  });

  it("identifies P2SH script type correctly", () => {
    // Standard P2SH script pattern (23 bytes)  
    const p2shScript = "0xa914" + "00".repeat(20) + "87";
    
    const { result } = simnet.callReadOnlyFn(
      "script-parser",
      "get-script-type", 
      [p2shScript],
      address1
    );
    expect(result).toBeOk(2); // SCRIPT_TYPE_P2SH
  });

  it("identifies unknown script types", () => {
    const unknownScript = "0x12345678";
    
    const { result } = simnet.callReadOnlyFn(
      "script-parser",
      "get-script-type",
      [unknownScript], 
      address1
    );
    expect(result).toBeOk(0); // SCRIPT_TYPE_UNKNOWN
  });

  it("validates script parsing with all components", () => {
    const testScript = "0x76a914" + "00".repeat(20) + "88ac";
    
    const { result } = simnet.callReadOnlyFn(
      "script-parser",
      "parse-script",
      [testScript],
      address1
    );
    
    expect(result).toBeOk({
      script: testScript,
      length: 25,
      type: 1, // P2PKH
      complexity: {
        length: 25,
        "unique-opcodes": 3,
        "complexity-score": 55
      }
    });
  });

  it("rejects scripts that are too long", () => {
    // Create a script longer than max length
    const longScript = "0x" + "00".repeat(1001);
    
    const { result } = simnet.callReadOnlyFn(
      "script-parser", 
      "parse-script",
      [longScript],
      address1
    );
    expect(result).toBeErr(1002); // ERR_SCRIPT_TOO_LONG
  });

  it("validates opcodes in a script", () => {
    const validScript = "0x76a914"; // OP_DUP OP_HASH160 OP_PUSH_20
    
    const { result } = simnet.callReadOnlyFn(
      "script-parser",
      "validate-opcodes", 
      [validScript],
      address1
    );
    expect(result).toBeOk(true);
  });
});