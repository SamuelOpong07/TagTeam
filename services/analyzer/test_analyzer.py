from datetime import date
from main import AnalyzeRequest, DailyReportItem, TaskItem, evaluate_project


def test_evaluate_project_flags_critical_and_slip():
    req = AnalyzeRequest(
        baseEndDate="2027-02-12",
        tasks=[
            TaskItem(
                id=1,
                title="Electrical inspection",
                owner="Marcus O.",
                phase="Phase 2",
                priority="Critical",
                dueDate="2026-12-18",
                progress=80,
                blocker="Awaiting inspector",
            ),
            TaskItem(
                id=2,
                title="Site prep",
                owner="Samuel A.",
                phase="Phase 1",
                priority="Normal",
                dueDate="2026-11-12",
                progress=100,
                blocker="",
            ),
        ],
        dailyReports=[
            DailyReportItem(
                id=1,
                member="Marcus O.",
                taskId=1,
                date="2026-12-16",
                progress=80,
                impactDays=2,
            )
        ],
    )

    res = evaluate_project(req, today=date(2026, 12, 17))
    assert res.overallProgress == 90
    assert res.totalSlipDays == 2
    assert res.projectedEndDate == "2027-02-14"
    assert len(res.recommendations) == 1
    assert res.recommendations[0].taskId == 1
    assert res.riskScore > 0
