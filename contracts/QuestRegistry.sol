// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title QuestRegistry
/// @notice Quest catalogue + unified points ledger for Quanta Quest Hub on QMS.
/// @dev Projects create quests; users complete each quest once and earn points.
///      Trusted modules (e.g. DailyCheckIn) can award points through `award`,
///      so the leaderboard is a single source of truth across all activities.
contract QuestRegistry {
    struct Quest {
        string title;
        string description;
        string category; // e.g. "onchain", "social", "community", "builder"
        uint256 points;
        address creator;
        bool active;
        uint256 completions;
    }

    address public owner;
    Quest[] public quests;

    mapping(address => uint256) public pointsOf;
    mapping(address => bool) private _seen;
    mapping(address => bool) public isAwarder;
    mapping(uint256 => mapping(address => bool)) public hasCompleted;
    address[] public users;

    event QuestCreated(uint256 indexed questId, address indexed creator, string title, uint256 points);
    event QuestCompleted(uint256 indexed questId, address indexed user, uint256 points);
    event PointsAwarded(address indexed user, uint256 points, string reason);
    event AwarderUpdated(address indexed account, bool allowed);
    event QuestActiveUpdated(uint256 indexed questId, bool active);

    modifier onlyOwner() {
        require(msg.sender == owner, "QuestRegistry: not owner");
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    function setAwarder(address account, bool allowed) external onlyOwner {
        isAwarder[account] = allowed;
        emit AwarderUpdated(account, allowed);
    }

    /// @notice Create a quest. Any project wallet can publish a quest for its community.
    function createQuest(
        string calldata title,
        string calldata description,
        string calldata category,
        uint256 points
    ) external returns (uint256 questId) {
        require(bytes(title).length > 0, "QuestRegistry: empty title");
        require(points > 0 && points <= 10_000, "QuestRegistry: bad points");
        questId = quests.length;
        quests.push(Quest(title, description, category, points, msg.sender, true, 0));
        emit QuestCreated(questId, msg.sender, title, points);
    }

    function setQuestActive(uint256 questId, bool active) external {
        require(questId < quests.length, "QuestRegistry: no quest");
        require(msg.sender == quests[questId].creator || msg.sender == owner, "QuestRegistry: not creator");
        quests[questId].active = active;
        emit QuestActiveUpdated(questId, active);
    }

    /// @notice Complete a quest once per wallet and earn its points.
    /// @dev MVP self-claim for onchain-verifiable / demo quests. Offchain
    ///      verification adapters (Discord/X) are on the 90-day roadmap and
    ///      will gate this call behind signed attestations.
    function completeQuest(uint256 questId) external {
        require(questId < quests.length, "QuestRegistry: no quest");
        Quest storage quest = quests[questId];
        require(quest.active, "QuestRegistry: quest inactive");
        require(!hasCompleted[questId][msg.sender], "QuestRegistry: already completed");
        hasCompleted[questId][msg.sender] = true;
        quest.completions += 1;
        _addPoints(msg.sender, quest.points);
        emit QuestCompleted(questId, msg.sender, quest.points);
    }

    /// @notice Award points from a trusted module such as DailyCheckIn.
    function award(address user, uint256 points, string calldata reason) external {
        require(isAwarder[msg.sender], "QuestRegistry: not awarder");
        require(user != address(0) && points > 0, "QuestRegistry: bad award");
        _addPoints(user, points);
        emit PointsAwarded(user, points, reason);
    }

    function _addPoints(address user, uint256 points) internal {
        if (!_seen[user]) {
            _seen[user] = true;
            users.push(user);
        }
        pointsOf[user] += points;
    }

    function questCount() external view returns (uint256) {
        return quests.length;
    }

    function userCount() external view returns (uint256) {
        return users.length;
    }

    function getQuests(uint256 offset, uint256 limit) external view returns (Quest[] memory page) {
        uint256 total = quests.length;
        if (offset >= total) return new Quest[](0);
        uint256 end = offset + limit > total ? total : offset + limit;
        page = new Quest[](end - offset);
        for (uint256 i = offset; i < end; i++) {
            page[i - offset] = quests[i];
        }
    }

    /// @notice Top users by points. View-only sort; fine for testnet scale,
    ///         indexers take over at mainnet scale.
    function getLeaderboard(uint256 limit)
        external
        view
        returns (address[] memory ranked, uint256[] memory scores)
    {
        uint256 n = users.length;
        uint256 size = limit < n ? limit : n;
        ranked = new address[](size);
        scores = new uint256[](size);
        bool[] memory taken = new bool[](n);
        for (uint256 rank = 0; rank < size; rank++) {
            uint256 best = type(uint256).max;
            for (uint256 i = 0; i < n; i++) {
                if (taken[i]) continue;
                if (best == type(uint256).max || pointsOf[users[i]] > pointsOf[users[best]]) {
                    best = i;
                }
            }
            taken[best] = true;
            ranked[rank] = users[best];
            scores[rank] = pointsOf[users[best]];
        }
    }
}
