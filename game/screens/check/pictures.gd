extends SceneTree
## Puts the browser's and the engine's pictures side by side (browser left) and measures how far apart they are.
func _init() -> void:
	var dir := OS.get_cmdline_user_args()[0]; DirAccess.make_dir_recursive_absolute(dir + "/both")
	for f in DirAccess.get_files_at(dir + "/own"):
		if not f.ends_with(".png"): continue
		var a := Image.load_from_file(dir + "/web/" + f); var b := Image.load_from_file(dir + "/own/" + f)
		if a == null or a.get_size() != b.get_size(): print(f, " sizes differ: ", a.get_size() if a else "none", " ", b.get_size()); continue
		a.convert(Image.FORMAT_RGB8); b.convert(Image.FORMAT_RGB8); var m := a.compute_image_metrics(b, false)
		print("%-22s average difference %.2f of 255, PSNR %.1f dB" % [f, m.mean, m.peak_snr])
		var both := Image.create_empty(a.get_width() * 2 + 8, a.get_height(), false, Image.FORMAT_RGB8); both.blit_rect(a, Rect2i(Vector2i.ZERO, a.get_size()), Vector2i.ZERO); both.blit_rect(b, Rect2i(Vector2i.ZERO, a.get_size()), Vector2i(a.get_width() + 8, 0)); both.save_png(dir + "/both/" + f)
	quit()
