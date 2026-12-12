
export const CONTRACT_ADDRESS =
  "0xA939bEB309c65860904CD14B50638d24ad36c846";

export const CONTRACT_ABI = [
  // Device
  "function getDevice(uint256 _deviceId) view returns (tuple(uint256 id, string name, string brand, string model, bytes32 serialHash, string metadataCID, address currentOwner, bool verified, bool exists))",
  "function nextDeviceId() view returns (uint256)",
  "function registerDevice(string _name, string _brand, string _model, bytes32 _serialHash, string _metadataCID)",

  // Ownership
  "function getOwnershipHistory(uint256 _deviceId) view returns (address[])",
  "function transferOwnership(uint256 _deviceId, address _newOwner)",

  // Service
  "function getServiceHistory(uint256 _deviceId) view returns (tuple(string description, string documentCID, address technician, uint256 timestamp)[])",
  "function addServiceRecord(uint256 _deviceId, string _description, string _documentCID)",

  // Verification
  "function setDeviceVerification(uint256 _deviceId, bool _status)",
  "function setVerifier(address _verifier, bool _status)",
  "function verifiers(address) view returns (bool)",

  // Administration
  "function contractOwner() view returns (address)",

  // Events
  "event DeviceRegistered(uint256 indexed deviceId, address indexed owner, string name)",
  "event OwnershipTransferred(uint256 indexed deviceId, address indexed previousOwner, address indexed newOwner)",
  "event ServiceRecordAdded(uint256 indexed deviceId, address indexed technician, string documentCID)",
  "event DeviceVerificationUpdated(uint256 indexed deviceId, bool verified)",
  "event VerifierUpdated(address indexed verifier, bool status)"
];
