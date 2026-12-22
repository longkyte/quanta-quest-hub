// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "./QuestRegistry.sol";

/// @title DailyCheckIn
/// @notice One onchain check-in per UTC day, with streaks and streak bonuses.
/// @dev Points are credited into QuestRegistry so quests and check-ins share
///      one leaderboard. Every check-in leaves a transaction hash as proof of
///      real activity on QMS Testnet 2.
contract DailyCheckIn {
    uint256 public constant BASE_POINTS = 10;
    uint256 public constant MAX_STREAK_BONUS_DAYS = 7;
    uint256 public constant BONUS_PER_STREAK_DAY = 2;

    QuestRegistry public immutable registry;

    mapping(address => uint256) public lastCheckInDay; // UTC day number
    mapping(address => uint256) public streakOf;
    mapping(address => uint256) public totalCheckInsOf;
    uint256 public totalCheckIns;

    event CheckedIn(address indexed user, uint256 day, uint256 streak, uint256 pointsEarned);

    constructor(address registry_) {
        require(registry_ != address(0), "DailyCheckIn: zero registry");
        registry = QuestRegistry(registry_);
    }

    function today() public view returns (uint256) {
        return block.timestamp / 1 days;
    }

    function canCheckIn(address user) external view returns (bool) {
        return lastCheckInDay[user] < today();
    }

    /// @notice Points the next check-in would earn for `user`.
    function previewPoints(address user) public view returns (uint256) {
        uint256 nextStreak = lastCheckInDay[user] == today() - 1 ? streakOf[user] + 1 : 1;
        uint256 bonusDays = nextStreak > MAX_STREAK_BONUS_DAYS ? MAX_STREAK_BONUS_DAYS : nextStreak;
        return BASE_POINTS + bonusDays * BONUS_PER_STREAK_DAY;
    }

    function checkIn() external returns (uint256 streak, uint256 pointsEarned) {
        uint256 day = today();
        uint256 last = lastCheckInDay[msg.sender];
        require(last < day, "DailyCheckIn: already checked in today");

        streak = last == day - 1 ? streakOf[msg.sender] + 1 : 1;
        pointsEarned = previewPoints(msg.sender);

        lastCheckInDay[msg.sender] = day;
        streakOf[msg.sender] = streak;
        totalCheckInsOf[msg.sender] += 1;
        totalCheckIns += 1;

        registry.award(msg.sender, pointsEarned, "daily-check-in");
        emit CheckedIn(msg.sender, day, streak, pointsEarned);
    }
}
