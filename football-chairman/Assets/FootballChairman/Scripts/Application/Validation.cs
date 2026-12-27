using System;
using System.Collections.Generic;
using System.Linq;

namespace FootballChairman.App
{
    /// <summary>A problem with one input, worded for the player.</summary>
    public readonly struct InputError
    {
        public readonly string Field, Message;
        public InputError(string field, string message) { Field = field; Message = message; }
        public override string ToString() => Message;
    }

    /// <summary>Thrown if a service is called with input its own Validate method rejects.</summary>
    public sealed class InvalidInputException : ArgumentException
    {
        public readonly IReadOnlyList<InputError> Errors;
        public InvalidInputException(IReadOnlyList<InputError> errors) : base(string.Join(" ", errors)) { Errors = errors; }
    }

    internal static class Check
    {
        public static void Name(List<InputError> errors, string field, string label, string value, int min, int max)
        {
            string v = value?.Trim() ?? "";
            if (v.Length == 0) errors.Add(new InputError(field, $"Enter {label}."));
            else if (v.Length < min || v.Length > max)
                errors.Add(new InputError(field, $"{Capital(label)} must be {min} to {max} characters."));
            else if (!v.Any(char.IsLetter) || v.Any(c => !(char.IsLetterOrDigit(c) || " .'-&".IndexOf(c) >= 0)))
                errors.Add(new InputError(field, $"{Capital(label)} can use letters, numbers, spaces and . ' - & only."));
        }

        public static void OneOf(List<InputError> errors, string field, string label, string value, IEnumerable<string> allowed)
        {
            if (!allowed.Contains(value)) errors.Add(new InputError(field, $"Choose {label}."));
        }

        private static string Capital(string label)
        {
            string noun = label.StartsWith("a ") ? label.Substring(2) : label;
            return char.ToUpperInvariant(noun[0]) + noun.Substring(1);
        }
    }
}
