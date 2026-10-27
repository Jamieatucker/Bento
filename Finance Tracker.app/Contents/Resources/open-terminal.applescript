-- Runs the finance-tracker command in exactly one Terminal window.
-- A cold launch of Terminal opens its own default window, and a plain
-- `do script` would then open a second one, leaving the first blank.
on run argv
	set cmd to "exec " & quoted form of (item 1 of argv)
	if application "Terminal" is running then
		tell application "Terminal"
			do script cmd
			activate
		end tell
	else
		tell application "Terminal"
			activate
			repeat 50 times
				if (count of windows) > 0 then exit repeat
				delay 0.1
			end repeat
			if (count of windows) > 0 then
				do script cmd in window 1
			else
				do script cmd
			end if
		end tell
	end if
end run
