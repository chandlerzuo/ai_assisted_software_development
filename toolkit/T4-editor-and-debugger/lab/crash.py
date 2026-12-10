def average(xs):
    return sum(xs) / len(xs)

def report(groups):
    for name, xs in groups.items():
        print(name, average(xs))

report({"web": [120, 80, 95], "batch": []})
