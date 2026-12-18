from datetime import date, timedelta
from typing import List, Optional

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

app = FastAPI(title="TagTeam Critical-Path Analyzer", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:8000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class TaskItem(BaseModel):
    id: int
    title: str
    owner: str
    phase: str
    priority: str = "Normal"
    dueDate: str
    progress: int = Field(ge=0, le=100)
    blocker: str = ""


class DailyReportItem(BaseModel):
    id: int
    member: str
    taskId: int
    date: str
    progress: int
    impactDays: int = 0
    workDone: str = ""
    blockers: str = ""


class AnalyzeRequest(BaseModel):
    baseEndDate: str
    tasks: List[TaskItem]
    dailyReports: List[DailyReportItem] = []


class ActionRecommendation(BaseModel):
    taskId: int
    title: str
    owner: str
    dueDate: str
    urgencyScore: int
    reason: str


class AnalyzeResponse(BaseModel):
    healthStatus: str
    riskScore: int
    overallProgress: int
    totalSlipDays: int
    projectedEndDate: str
    recommendations: List[ActionRecommendation]


def evaluate_project(payload: AnalyzeRequest, today: Optional[date] = None) -> AnalyzeResponse:
    ref_day = today or date.today()
    tasks = payload.tasks
    total_tasks = len(tasks)
    overall_progress = round(sum(t.progress for t in tasks) / total_tasks) if total_tasks else 0
    total_slip_days = sum(r.impactDays for r in payload.dailyReports)

    base_end = date.fromisoformat(payload.baseEndDate)
    projected_end = base_end + timedelta(days=total_slip_days)

    recommendations: List[ActionRecommendation] = []
    risk_points = max(0, total_slip_days * 8)

    for task in tasks:
        if task.progress >= 100:
            continue

        due = date.fromisoformat(task.dueDate)
        days_left = (due - ref_day).days
        score = 0
        reasons: List[str] = []

        if days_left < 0:
            score += 50
            reasons.append(f"Overdue by {abs(days_left)} day(s)")
        elif days_left <= 3:
            score += 35
            reasons.append(f"Due in {days_left} day(s)")
        elif days_left <= 7:
            score += 15
            reasons.append("Due within 7 days")

        if task.priority == "Critical":
            score += 30
            reasons.append("Critical path")
        elif task.priority == "High":
            score += 15
            reasons.append("High priority")

        if task.blocker.strip():
            score += 25
            reasons.append(f"Blocked: {task.blocker.strip()}")

        if score >= 30:
            risk_points += min(25, score // 3)
            recommendations.append(
                ActionRecommendation(
                    taskId=task.id,
                    title=task.title,
                    owner=task.owner,
                    dueDate=task.dueDate,
                    urgencyScore=min(100, score),
                    reason=" • ".join(reasons),
                )
            )

    recommendations.sort(key=lambda r: r.urgencyScore, reverse=True)
    risk_score = min(100, risk_points)

    if risk_score >= 65:
        health = "At Risk"
    elif risk_score >= 30:
        health = "Needs Attention"
    else:
        health = "On Track"

    return AnalyzeResponse(
        healthStatus=health,
        riskScore=risk_score,
        overallProgress=overall_progress,
        totalSlipDays=total_slip_days,
        projectedEndDate=projected_end.isoformat(),
        recommendations=recommendations[:5],
    )


@app.get("/health")
def health_check():
    return {"status": "ok", "service": "tagteam-analyzer"}


@app.post("/analyze", response_model=AnalyzeResponse)
def analyze_project(payload: AnalyzeRequest):
    return evaluate_project(payload)
