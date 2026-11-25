using BrewForge.Domain.Common;
using BrewForge.Domain.Courses;
using BrewForge.Domain.Identity;
using BrewForge.Domain.Launch;
using BrewForge.Domain.Quality;
using BrewForge.Domain.Training;
using BrewForge.Domain.Recipes;
using static BrewForge.Domain.Tests.Recipes.RecipeFixtures;

// Actual Domain source compiled read-only into this FE-owned console. No API host,
// EF/database, schema scripts, seed, env credentials, network or system clock mutation.
var checks = 0;
void Check(string name, bool condition) { if (!condition) throw new Exception("FAIL " + name); checks++; Console.WriteLine("PASS_ISOLATED " + name); }
void Refusal(string name, Action action, string? rule = null) {
    try { action(); } catch (DomainException e) { Check(name, rule is null ? e.Kind == ErrorKind.Validation : e.Rule == rule); return; }
    throw new Exception("FAIL expected domain refusal: " + name);
}
var now = new DateTimeOffset(2026, 11, 20, 2, 0, 0, TimeSpan.Zero);
var baseline = TrainingRegulation.Create(CourseType.Equipment, RoleName.Trainee, null, 14, 2, 80, new DateOnly(2026, 1, 1), 1);
var configured = TrainingRegulation.Create(CourseType.Equipment, RoleName.Trainee, CourseType.Induction, 14, 2, 80, new DateOnly(2026, 11, 1), 1);
Check("Other-course prerequisite resolution follows configured effective date", TrainingRegulation.InForce([baseline, configured], CourseType.Equipment, new DateOnly(2026, 10, 31))!.PrerequisiteType is null && TrainingRegulation.InForce([baseline, configured], CourseType.Equipment, new DateOnly(2026, 11, 20))!.PrerequisiteType == CourseType.Induction);
var legacy = new RetrainingObligation(11, 101, legacy: true, now.AddDays(-20));
Check("L01 legacy pending never completed from old pass", legacy.Legacy && legacy.Status == ObligationStatus.Pending && !legacy.IsMetBy(true, now.AddDays(-30)) && !legacy.IsMetBy(true, now));
legacy.LinkCycle(7, 17, 99, now);
Check("L02 only linked-cycle pass after assignment meets actual legacy duty", !legacy.IsMetBy(true, now.AddTicks(-1)) && legacy.IsMetBy(true, now.AddMinutes(1)));
Check("L05 reset/not-passed cycle cannot satisfy legacy duty", !legacy.IsMetBy(false, now.AddDays(1)) && !legacy.IsMetBy(true, null));
var other = new RetrainingObligation(12, 101, legacy: true, now.AddDays(-19));
other.LinkCycle(7, 17, 99, now.AddMinutes(2));
Check("L05 shared cycle can meet earlier duty without meeting later one", legacy.EnrollmentId == other.EnrollmentId && legacy.IsMetBy(true, now.AddMinutes(1)) && !other.IsMetBy(true, now.AddMinutes(1)));
Refusal("L06 blank exemption reason is refused", () => other.Exempt(5, " ", now));
Refusal("L06 overlong exemption reason is refused", () => other.Exempt(5, new string('x', 501), now));
other.Exempt(5, "TEST_ONLY employee left", now);
Check("L06 exemption completes only its own duty and records actor/reason", other.Status == ObligationStatus.Exempted && other.IsMetBy(false, null) && other.ExemptedBy == 5 && other.ExemptReason == "TEST_ONLY employee left" && legacy.Status == ObligationStatus.Assigned);
Refusal("L06 repeat exemption immutable", () => other.Exempt(5, "another reason", now), "OBLIGATION_EXEMPTED");
Refusal("L06 exempted obligation cannot be reassigned", () => other.LinkCycle(7, 17, 100, now), "OBLIGATION_EXEMPTED");
foreach (var decision in new[] { LaunchDecisionType.Rollout, LaunchDecisionType.Revise, LaunchDecisionType.Discontinue }) {
    var recipe = WithId(Recipe.Create("TEST_ONLY", "Synthetic pilot", RecipeCategory.Tea, RecipeOrigin.New, 2, now), 12);
    var pilot = PilotProgram.Create(recipe, ReleasedVersion(), [], "TEST_ONLY", new DateOnly(2026, 11, 1), new DateOnly(2026, 11, 2), PilotCriteria.Create([new PilotCriterion(CriterionType.Absolute, CupsPerDayPerBranch: 1)]), 2, [1], 3);
    Refusal("PIL03 " + decision + " before ENDED refused", () => pilot.Decide(decision, "{}", 3, now), "BR-27");
    pilot.Start(new DateOnly(2026, 11, 1));
    Check("PIL02 actual no-sales evaluation incomplete", PilotEvaluator.Evaluate(pilot, new DateOnly(2026, 11, 3), [], []).Overall == Verdict.Incomplete);
    Check("PIL04 calendar end in memory, no system clock change", pilot.EndIfDue(new DateOnly(2026, 11, 3)));
    var saved = pilot.Decide(decision, "{\"overall\":\"INCOMPLETE\"}", 3, now);
    Check("PIL04 " + decision + " stores incomplete evaluation without inventing pass gate", saved.Decision == decision && pilot.State == PilotState.Ended && saved.EvaluatedJson.Contains("INCOMPLETE"));
    Refusal("PIL04 " + decision + " repeat refused", () => pilot.Decide(decision, "{}", 3, now), "BR-27");
}
Console.WriteLine($"Completed {checks} actual-source isolated domain checks; no DB/migrations/seeds.");
