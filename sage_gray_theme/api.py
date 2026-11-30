import frappe


@frappe.whitelist()
def switch_theme(theme):
    if theme in ["Dark", "Light", "Automatic", "Sage Teal", "Sage Gray", "Sage-Gray"]:
        val = "Sage Gray" if theme in ("Sage Gray", "Sage-Gray") else theme
        frappe.db.set_value("User", frappe.session.user, "desk_theme", val)
        frappe.db.commit()
    return {"status": "ok"}
