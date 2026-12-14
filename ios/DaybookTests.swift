import XCTest

/// Run on an isolated iPhone simulator with the packaged web edition.
/// All interactions here leave daybook entries and the device clock alone.
final class DaybookTests: XCTestCase {
    private let app = XCUIApplication()

    override func setUp() {
        continueAfterFailure = false
        app.launch()
    }

    private func tap(_ label: String, file: StaticString = #filePath, line: UInt = #line) {
        // WKWebView exposes button, popup and pressed controls as different
        // accessibility types. Match the full label so Easter is distinct
        // from the Easter Triduum.
        let control = app.descendants(matching: .any)
            .matching(NSPredicate(format: "label == %@", label)).firstMatch
        XCTAssertTrue(control.waitForExistence(timeout: 8), "Missing \(label)", file: file, line: line)
        control.tap()
    }

    func testCelebrations() {
        tap("Demos")
        tap("Preview Christmas")
        tap("Bell sounds")
        tap("Follow the star")
        tap("Open the treasures")
        tap("Gold")
        tap("Finish demo")

        tap("Demos")
        tap("Preview Easter")
        tap("Enter the garden")
        tap("Walk to Emmaus")
        tap("Invite")
        tap("Finish demo")
        XCTAssertTrue(app.descendants(matching: .any)["Demos"].waitForExistence(timeout: 5))
    }

    func testFullJourneyAndTabs() {
        tap("Journey")
        for stop in ["Advent", "Christmas", "Ordinary Time after Christmas", "Lent",
                     "Easter Triduum", "Easter", "Ordinary Time after Pentecost",
                     "St. Michael’s Lent", "Ordinary Time after St. Michael’s Lent"] {
            tap(stop)
            tap("Back to map")
        }
        tap("Training")
        tap("Progress")
        tap("Today")
        XCTAssertTrue(app.descendants(matching: .any)["Demos"].waitForExistence(timeout: 5))
    }

    func testJourneyReturnToToday() {
        tap("Journey")
        // Next year always makes Return to today available, even during Easter.
        tap("Next liturgical year")
        tap("Show season list")
        // The row includes the year's variable dates in its accessibility label.
        let easter = app.descendants(matching: .any).matching(NSPredicate(
            format: "label BEGINSWITH %@ AND NOT label BEGINSWITH %@", "Easter ", "Easter Triduum"
        )).firstMatch
        XCTAssertTrue(easter.waitForExistence(timeout: 5))
        easter.tap()
        XCTAssertTrue(app.descendants(matching: .any)["Back to season list"].waitForExistence(timeout: 5))
        tap("Return to today")
        XCTAssertTrue(app.descendants(matching: .any)["Show season list"].waitForExistence(timeout: 5))
        XCTAssertFalse(app.descendants(matching: .any)["Return to today"].exists)
    }

    func testTrainingAndPrayerVisit() {
        tap("Training")
        let movement = app.descendants(matching: .any)
            .matching(NSPredicate(format: "label BEGINSWITH %@", "Complete movement challenge")).firstMatch
        let prayer = app.descendants(matching: .any)
            .matching(NSPredicate(format: "label BEGINSWITH %@", "Complete prayer")).firstMatch
        XCTAssertTrue(movement.waitForExistence(timeout: 5))
        XCTAssertTrue(prayer.waitForExistence(timeout: 5))
        tap("Movement ideas")
        tap("Close ideas")
        let visit = app.descendants(matching: .any)
            .matching(NSPredicate(format: "label IN %@", ["Pray now", "Pray again"])).firstMatch
        XCTAssertTrue(visit.waitForExistence(timeout: 5))
        visit.tap()
        tap("Close prayer")
        XCTAssertTrue(visit.waitForExistence(timeout: 5))
        app.swipeUp()
        tap("Next week")
        tap("Jump to today")
        XCTAssertTrue(visit.waitForExistence(timeout: 5))
    }
}
