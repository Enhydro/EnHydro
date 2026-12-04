// Screens import icons from this package's index, which loads one module per icon: 8 s or more on
// Windows. A suite that imports a screen inside a test or hook imports this first, so the load
// happens while the file is collected and does not count against that test's or hook's time limit.
import '@phosphor-icons/react'
