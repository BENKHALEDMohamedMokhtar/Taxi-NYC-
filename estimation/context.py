from .catalogue import AXES


def navigation(request):
    """Donne la liste des axes aux pages qui la présentent."""
    return {"axes": AXES}
