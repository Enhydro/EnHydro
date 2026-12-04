"""Record one X11 screen with the system output and the microphone as two audio tracks.

Prints READY once the pipeline is playing. A line on stdin (or its end) stops the
recording: the file is finalized before the process exits.
"""
import argparse
import sys
import threading

import gi

gi.require_version('Gst', '1.0')
from gi.repository import GLib, Gst  # noqa: E402


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--output', required=True)
    parser.add_argument('--system-source', default='@DEFAULT_MONITOR@')
    parser.add_argument('--mic-source', default='@DEFAULT_SOURCE@')
    options = parser.parse_args()

    Gst.init(None)
    pipeline = Gst.parse_launch(
        'webmmux name=mux ! filesink name=out '
        'ximagesrc use-damage=false show-pointer=true ! video/x-raw,framerate=10/1 '
        '! videoconvert ! videoscale ! video/x-raw,format=I420 '
        '! vp8enc deadline=1 cpu-used=8 ! queue max-size-time=0 max-size-bytes=0 max-size-buffers=0 ! mux. '
        'pulsesrc name=system provide-clock=false ! queue ! audioconvert ! audioresample '
        '! opusenc ! queue max-size-time=0 max-size-bytes=0 max-size-buffers=0 ! mux. '
        'pulsesrc name=mic provide-clock=false ! queue ! audioconvert ! audioresample '
        '! opusenc ! queue max-size-time=0 max-size-bytes=0 max-size-buffers=0 ! mux.'
    )
    # Set as properties so that paths and device names are never parsed as pipeline syntax.
    pipeline.get_by_name('out').set_property('location', options.output)
    pipeline.get_by_name('system').set_property('device', options.system_source)
    pipeline.get_by_name('mic').set_property('device', options.mic_source)

    loop = GLib.MainLoop()
    failure = []
    ready = []

    def on_message(_bus, message):
        if message.type == Gst.MessageType.EOS:
            loop.quit()
        elif message.type == Gst.MessageType.ERROR:
            error, _debug = message.parse_error()
            failure.append(error.message)
            loop.quit()
        elif (message.type == Gst.MessageType.STATE_CHANGED and message.src == pipeline
              and not ready and message.parse_state_changed()[1] == Gst.State.PLAYING):
            ready.append(True)
            print('READY', flush=True)

    bus = pipeline.get_bus()
    bus.add_signal_watch()
    bus.connect('message', on_message)

    def wait_for_stop():
        sys.stdin.readline()
        GLib.idle_add(lambda: pipeline.send_event(Gst.Event.new_eos()) and False)

    threading.Thread(target=wait_for_stop, daemon=True).start()
    if pipeline.set_state(Gst.State.PLAYING) == Gst.StateChangeReturn.FAILURE:
        message = bus.pop_filtered(Gst.MessageType.ERROR)
        failure.append(message.parse_error()[0].message if message else 'Recording could not start.')
    else:
        loop.run()
    pipeline.set_state(Gst.State.NULL)
    if failure:
        print(failure[0], file=sys.stderr)
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())
